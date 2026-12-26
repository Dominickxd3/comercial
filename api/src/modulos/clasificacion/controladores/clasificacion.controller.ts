import { Body, Controller, Get, Param, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import type { Persona } from '../../../comun/tipos/persona';
import { parseId } from '../../../comun/validaciones/campos';
import { Yo } from '../../acceso/guardias/sesion.guard';
import { Guardado } from '../../auditoria/decoradores/guardado.decorator';
import type { Contexto } from '../../auditoria/tipos/registro';
import { ClasificacionService } from '../servicios/clasificacion.service';
import { parseClasificacion } from '../validaciones/clasificacion.validacion';

@ApiTags('clasificacion')
@Controller()
export class ClasificacionController {
  constructor(private readonly clasificacion: ClasificacionService) {}

  @Get('principales')
  @ApiOperation({ summary: 'Clientes principales de mis carteras, para enlazar un tercero' })
  async principales(@Yo() yo: Persona, @Query('q') q: unknown) {
    return { principales: await this.clasificacion.principales(yo, typeof q === 'string' ? q.slice(0, 100) : '') };
  }

  @Get('clientes/:id/clasificacion')
  @ApiOperation({ summary: 'Si es directo, tercero o principal, y con quién se relaciona' })
  de(@Yo() yo: Persona, @Param('id') id: string) { return this.clasificacion.de(yo, parseId(id, 'El cliente')); }

  @Put('clientes/:id/clasificacion')
  @ApiOperation({ summary: 'Clasificar el cliente' })
  async cambiar(@Guardado() contexto: Contexto, @Param('id') id: string, @Body() body: unknown) {
    await this.clasificacion.cambiar(contexto, parseId(id, 'El cliente'), parseClasificacion(body));
    return { success: true };
  }
}
