import { Module } from '@nestjs/common';

import { ConsumoController } from './controladores/consumo.controller';
import { ClaveDisco } from './repositorios/clave.disco';
import { ConsumoSql } from './repositorios/consumo.sql';
import { ClaveService } from './servicios/clave.service';
import { ConsumoService } from './servicios/consumo.service';

@Module({ controllers: [ConsumoController], providers: [ConsumoSql, ClaveDisco, ConsumoService, ClaveService] })
export class ConsumoMapasModule {}
