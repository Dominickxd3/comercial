import { Module } from '@nestjs/common';

import { SincronizacionController } from './controladores/sincronizacion.controller';
import { SincronizacionSql } from './repositorios/sincronizacion.sql';

@Module({ controllers: [SincronizacionController], providers: [SincronizacionSql] })
export class SincronizacionModule {}
