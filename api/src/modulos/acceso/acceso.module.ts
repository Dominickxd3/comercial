import { Module } from '@nestjs/common';

import { IngresoController } from './controladores/ingreso.controller';
import { SesionesSql } from './repositorios/sesiones.sql';
import { IngresoService } from './servicios/ingreso.service';
import { SesionesRepositorio } from './tipos/sesion';

@Module({
  controllers: [IngresoController],
  providers: [IngresoService, { provide: SesionesRepositorio, useClass: SesionesSql }],
  exports: [IngresoService],
})
export class AccesoModule {}
