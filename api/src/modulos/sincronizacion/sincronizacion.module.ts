import { Module } from '@nestjs/common';

import { TiempoRealModule } from '../tiempoReal/tiempo-real.module';
import { SincronizacionController } from './controladores/sincronizacion.controller';
import { SincronizacionSql } from './repositorios/sincronizacion.sql';
import { VigilanciaSql } from './repositorios/vigilancia.sql';
import { VigilanciaService } from './servicios/vigilancia.service';

@Module({ imports: [TiempoRealModule], controllers: [SincronizacionController], providers: [SincronizacionSql, VigilanciaSql, VigilanciaService] })
export class SincronizacionModule {}
