import { Module } from '@nestjs/common';

import { AuditoriaModule } from '../auditoria/auditoria.module';
import { CarteraModule } from '../cartera/cartera.module';
import { PuntosController } from './controladores/puntos.controller';
import { PuntosSql } from './repositorios/puntos.sql';
import { PuntosService } from './servicios/puntos.service';
import { PuntosRepositorio } from './tipos/punto';

@Module({
  imports: [CarteraModule, AuditoriaModule],
  controllers: [PuntosController],
  providers: [PuntosService, { provide: PuntosRepositorio, useClass: PuntosSql }],
  exports: [PuntosService],
})
export class PuntosEntregaModule {}
