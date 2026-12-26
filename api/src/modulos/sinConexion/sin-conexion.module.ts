import { Module } from '@nestjs/common';

import { PaqueteController } from './controladores/paquete.controller';
import { PaqueteSql } from './repositorios/paquete.sql';

@Module({ controllers: [PaqueteController], providers: [PaqueteSql] })
export class SinConexionModule {}
