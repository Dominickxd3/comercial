import { Module } from '@nestjs/common';

import { ReportesController } from './controladores/reportes.controller';
import { EquipoSql } from './repositorios/equipo.sql';
import { ReportesSql } from './repositorios/reportes.sql';

@Module({ controllers: [ReportesController], providers: [ReportesSql, EquipoSql] })
export class ReportesModule {}
