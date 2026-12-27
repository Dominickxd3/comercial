import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import type { Persona } from '../../../comun/tipos/persona';
import type { Crudo } from '../../../comun/validaciones/campos';
import { Requiere, Yo } from '../../acceso/guardias/sesion.guard';
import { RevisionSql } from '../repositorios/revision.sql';
import { parseBandeja, parseMapa } from '../validaciones/revision.validacion';

@ApiTags('revision')
@Controller()
export class RevisionController {
  constructor(private readonly revision: RevisionSql) {}

  @Get('revision')
  @Requiere('REVISION')
  @ApiOperation({ summary: 'Puntos por revisar, corregidos, observados y aprobados' })
  bandeja(@Yo() yo: Persona, @Query() query: Crudo) { return this.revision.bandeja(yo, parseBandeja(query)); }

  @Get('mapa')
  @Requiere('MAPA')
  @ApiOperation({ summary: 'Puntos confirmados de mis clientes, para el mapa general' })
  mapa(@Yo() yo: Persona, @Query() query: Crudo) { return this.revision.mapa(yo, parseMapa(query)); }
}
