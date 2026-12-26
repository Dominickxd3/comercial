import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import type { Persona } from '../../../comun/tipos/persona';
import { parseId, parseVersion } from '../../../comun/validaciones/campos';
import { Yo } from '../../acceso/guardias/sesion.guard';
import { Guardado } from '../../auditoria/decoradores/guardado.decorator';
import type { Contexto } from '../../auditoria/tipos/registro';
import { evaluarUbicacion } from '../utilidades/evaluar-ubicacion';
import { PuntosService } from '../servicios/puntos.service';
import { parsePunto, parsePuntoNuevo, parseRevision } from '../validaciones/punto.validacion';

const cliente = (id: string) => parseId(id, 'El cliente');
const punto = (id: string) => parseId(id, 'El punto');

@ApiTags('puntos de entrega')
@Controller('clientes/:id/puntos')
export class PuntosController {
  constructor(private readonly puntos: PuntosService) {}

  @Get()
  @ApiOperation({ summary: 'Puntos de entrega del cliente' })
  async listar(@Yo() yo: Persona, @Param('id') id: string) { return { puntos: await this.puntos.listar(yo, cliente(id)) }; }

  @Post()
  @ApiOperation({ summary: 'Registrar un punto (queda como borrador hasta confirmarlo)' })
  async crear(@Guardado() contexto: Contexto, @Param('id') id: string, @Body() body: unknown) {
    return { id: await this.puntos.crear(contexto, cliente(id), parsePuntoNuevo(body)) };
  }

  @Post('evaluacion')
  @HttpCode(200)
  @ApiOperation({ summary: 'Comparar el marcador con la dirección, sin guardar' })
  evaluar(@Body() body: unknown) { return evaluarUbicacion(parsePunto(body, false)); }

  @Put(':punto')
  @ApiOperation({ summary: 'Actualizar un punto' })
  async actualizar(@Guardado() contexto: Contexto, @Param('id') id: string, @Param('punto') puntoId: string, @Body() body: unknown) {
    await this.puntos.actualizar(contexto, cliente(id), punto(puntoId), parseVersion(body), parsePunto(body));
    return { success: true };
  }

  @Post(':punto/confirmar')
  @HttpCode(200)
  @ApiOperation({ summary: 'Confirmar un punto con marcador y foto' })
  async confirmar(@Guardado() contexto: Contexto, @Param('id') id: string, @Param('punto') puntoId: string, @Body() body: unknown) {
    await this.puntos.confirmar(contexto, cliente(id), punto(puntoId), parseVersion(body));
    return { success: true };
  }

  @Post(':punto/revision')
  @HttpCode(200)
  @ApiOperation({ summary: 'Validar u observar un punto (no disponible para vendedores)' })
  async revisar(@Guardado() contexto: Contexto, @Param('id') id: string, @Param('punto') puntoId: string, @Body() body: unknown) {
    const { valida, observacion, apartados } = parseRevision(body);
    await this.puntos.revisar(contexto, cliente(id), punto(puntoId), parseVersion(body), valida, observacion, apartados);
    return { success: true };
  }

  @Delete(':punto')
  @ApiOperation({ summary: 'Retirar un punto (conserva su historial)' })
  async retirar(@Guardado() contexto: Contexto, @Param('id') id: string, @Param('punto') puntoId: string) {
    await this.puntos.retirar(contexto, cliente(id), punto(puntoId));
    return { success: true };
  }
}
