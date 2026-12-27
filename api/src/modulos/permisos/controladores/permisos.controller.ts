import { Body, Controller, Get, Param, Put } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import type { OrigenPeticion, Persona } from '../../../comun/tipos/persona';
import { parseId } from '../../../comun/validaciones/campos';
import { Origen, SoloRoles, Yo } from '../../acceso/guardias/sesion.guard';
import { PermisosService } from '../servicios/permisos.service';
import { parsePermisos } from '../validaciones/permisos.validacion';

@ApiTags('administracion')
@SoloRoles('ADMIN')
@Controller('administracion/permisos')
export class PermisosController {
  constructor(private readonly permisos: PermisosService) {}

  @Get()
  @ApiOperation({ summary: 'Qué puede ver y hacer cada persona. No incluye a los administradores, que pueden todo' })
  listar() { return this.permisos.listar(); }

  @Put(':id')
  @ApiOperation({ summary: 'Cambiar los permisos de una persona. Valen desde su siguiente petición y quedan en la auditoría' })
  async cambiar(@Yo() yo: Persona, @Param('id') id: string, @Body() body: unknown, @Origen() origen: OrigenPeticion) {
    await this.permisos.cambiar(yo, parseId(id, 'La persona'), parsePermisos(body), origen);
    return { success: true };
  }
}
