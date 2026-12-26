import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';

import { AccesoModule } from '../acceso/acceso.module';
import { NovedadesController } from './controladores/novedades.controller';
import { AvisarCambiosInterceptor } from './interceptores/avisar-cambios.interceptor';
import { NovedadesSql } from './repositorios/novedades.sql';
import { TiempoRealService } from './servicios/tiempo-real.service';
import { NovedadesRepositorio } from './tipos/novedad';

@Module({
  imports: [AccesoModule],
  controllers: [NovedadesController],
  providers: [TiempoRealService, { provide: NovedadesRepositorio, useClass: NovedadesSql }, { provide: APP_INTERCEPTOR, useClass: AvisarCambiosInterceptor }],
  exports: [TiempoRealService],
})
export class TiempoRealModule {}
