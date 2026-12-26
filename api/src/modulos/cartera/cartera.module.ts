import { Module } from '@nestjs/common';

import { CarteraController } from './controladores/cartera.controller';
import { CarteraSql } from './repositorios/cartera.sql';
import { CarteraService } from './servicios/cartera.service';
import { CarteraRepositorio } from './tipos/cartera';

@Module({
  controllers: [CarteraController],
  providers: [CarteraService, { provide: CarteraRepositorio, useClass: CarteraSql }],
  exports: [CarteraService],
})
export class CarteraModule {}
