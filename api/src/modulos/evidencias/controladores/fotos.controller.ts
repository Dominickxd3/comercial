import type { MultipartFile } from '@fastify/multipart';
import { BadRequestException, Controller, Delete, Get, Header, Param, PayloadTooLargeException, Post, Req, StreamableFile } from '@nestjs/common';
import { ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';

import type { Persona } from '../../../comun/tipos/persona';
import { type Crudo, parseId, parseUuid } from '../../../comun/validaciones/campos';
import { type Peticion, SoloRoles, Yo } from '../../acceso/guardias/sesion.guard';
import { contextoDe, Guardado } from '../../auditoria/decoradores/guardado.decorator';
import type { Contexto } from '../../auditoria/tipos/registro';
import { FotosService } from '../servicios/fotos.service';
import { parseFoto } from '../validaciones/foto.validacion';

interface PeticionArchivo extends Peticion { isMultipart(): boolean; file(): Promise<MultipartFile | undefined> }

/** Los campos del formulario van antes del archivo; `equipo` llega como JSON. */
function camposDe({ fields }: MultipartFile): Crudo {
  const texto = (nombre: string) => {
    const campo = fields[nombre];
    return campo && !Array.isArray(campo) && campo.type === 'field' ? campo.value : undefined;
  };
  let equipo: unknown = null;
  try { equipo = JSON.parse(String(texto('equipo'))); } catch { /* sin ubicación */ }
  return { tipo: texto('tipo'), origen: texto('origen'), clave: texto('clave'), motivo: texto('motivo'), equipo };
}

@ApiTags('evidencias')
@Controller()
export class FotosController {
  constructor(private readonly fotos: FotosService) {}

  @Get('clientes/:id/fotos')
  @ApiOperation({ summary: 'Fotos de los puntos del cliente' })
  async listar(@Yo() yo: Persona, @Param('id') id: string) { return { fotos: await this.fotos.listar(yo, parseId(id, 'El cliente')) }; }

  @Get('clientes/:id/fotos/versiones')
  @SoloRoles('SUPERVISOR', 'DISTRIBUCION', 'ADMIN')
  @ApiOperation({ summary: 'Todas las fotos del cliente, también las reemplazadas' })
  async versiones(@Yo() yo: Persona, @Param('id') id: string) { return { fotos: await this.fotos.versiones(yo, parseId(id, 'El cliente')) }; }

  @Post('clientes/:id/puntos/:punto/fotos')
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Subir una foto del punto' })
  async subir(@Param('id') id: string, @Param('punto') punto: string, @Req() request: PeticionArchivo) {
    const archivo = request.isMultipart() ? await request.file() : undefined;
    if (!archivo) throw new BadRequestException('Falta la foto.');
    const contenido = await archivo.toBuffer().catch(() => { throw new PayloadTooLargeException('La foto pesa demasiado. El máximo es 8 MB.'); });
    const campos = camposDe(archivo);
    return { id: await this.fotos.subir(contextoDe(request, campos), parseId(id, 'El cliente'), parseId(punto, 'El punto'), parseFoto(campos), contenido,
      campos.clave === undefined ? undefined : parseUuid(campos.clave)) };
  }

  @Get('fotos/:foto')
  @Header('Cache-Control', 'private, no-cache')
  @ApiOperation({ summary: 'Foto de un punto de mi cartera' })
  async foto(@Yo() yo: Persona, @Param('foto') foto: string) {
    return new StreamableFile(await this.fotos.leer(yo, parseUuid(foto)), { type: 'image/webp' });
  }

  @Delete('fotos/:foto')
  @ApiOperation({ summary: 'Retirar una foto (conserva el archivo para el historial)' })
  async retirar(@Guardado() contexto: Contexto, @Param('foto') foto: string) {
    await this.fotos.retirar(contexto, parseUuid(foto));
    return { success: true };
  }
}
