import { Module } from '@nestjs/common';

import { AdministracionController } from './controladores/administracion.controller';
import { AdministracionSql } from './repositorios/administracion.sql';
import { AdministracionService } from './servicios/administracion.service';
import { AdministracionRepositorio } from './tipos/usuario';

@Module({
  controllers: [AdministracionController],
  providers: [AdministracionService, { provide: AdministracionRepositorio, useClass: AdministracionSql }],
})
export class AdministracionModule {}
