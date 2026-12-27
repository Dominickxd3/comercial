import { Body, Controller, Get, Headers, HttpCode, Post, Res } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';

import type { OrigenPeticion } from '../../../comun/tipos/persona';
import { parseEquipo } from '../../auditoria/validaciones/registro.validacion';
import { Origen, Publico } from '../guardias/sesion.guard';
import { IngresoService } from '../servicios/ingreso.service';
import { parseIngreso } from '../validaciones/ingreso.validacion';

interface Respuesta { header(name: string, value: string): unknown }

@ApiTags('acceso')
@Publico()
@Controller('sesion')
export class IngresoController {
  constructor(private readonly ingreso: IngresoService) {}

  @Get()
  @ApiOperation({ summary: 'Persona con sesión abierta en el portal, o por qué se cerró' })
  async sesion(@Headers('cookie') cookie: string | undefined, @Headers('x-automatica') automatica: string | undefined) {
    const estado = await this.ingreso.estado(cookie, automatica === undefined);
    const opciones = { googleClientId: this.ingreso.googleClientId() };
    if (!estado.usuario) return { usuario: null, aviso: estado.motivo ? this.ingreso.aviso(estado) : null, opciones };
    const { cuenta, nombre, rol, permisos, ultimoIngreso } = estado.usuario;
    return { usuario: { cuenta, nombre, rol, permisos, ultimoIngreso }, aviso: null, opciones };
  }

  @Post()
  @HttpCode(200)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @ApiOperation({ summary: 'Ingresar al portal con el usuario del ERP o con Google' })
  async entrar(@Body() body: unknown, @Origen() origen: OrigenPeticion, @Res({ passthrough: true }) reply: Respuesta) {
    const datos = parseIngreso(body);
    const opciones = { reemplazar: datos.reemplazar, origen, equipo: parseEquipo(body) };
    reply.header('Set-Cookie', 'idToken' in datos
      ? await this.ingreso.conGoogle(datos.idToken, opciones) : await this.ingreso.conErp(datos.usuario, datos.clave, opciones));
    return { success: true };
  }

  @Post('salir')
  @HttpCode(200)
  @ApiOperation({ summary: 'Cerrar la sesión del portal' })
  async salir(@Headers('cookie') cookie: string | undefined, @Origen() origen: OrigenPeticion, @Res({ passthrough: true }) reply: Respuesta) {
    reply.header('Set-Cookie', await this.ingreso.salir(cookie, origen));
    return { success: true };
  }
}
