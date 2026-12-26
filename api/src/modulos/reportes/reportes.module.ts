import { Module } from '@nestjs/common';

import { ReportesController } from './controladores/reportes.controller';
import { ReportesSql } from './repositorios/reportes.sql';

@Module({ controllers: [ReportesController], providers: [ReportesSql] })
export class ReportesModule {}
