import { Module } from '@nestjs/common';

import { AdministracionController } from './controladores/administracion.controller';
import { AdministracionSql } from './repositorios/administracion.sql';
import { SolicitudesSql } from './repositorios/solicitudes.sql';
import { AdministracionService } from './servicios/administracion.service';
import { SolicitudesService } from './servicios/solicitudes.service';
import { AdministracionRepositorio } from './tipos/usuario';

@Module({
  controllers: [AdministracionController],
  providers: [SolicitudesService, SolicitudesSql, AdministracionService, { provide: AdministracionRepositorio, useClass: AdministracionSql }],
})
export class AdministracionModule {}
