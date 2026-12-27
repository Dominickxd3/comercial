import { Module } from '@nestjs/common';

import { PermisosController } from './controladores/permisos.controller';
import { PermisosSql } from './repositorios/permisos.sql';
import { PermisosService } from './servicios/permisos.service';

@Module({ controllers: [PermisosController], providers: [PermisosSql, PermisosService] })
export class PermisosModule {}
