import { Module } from '@nestjs/common';

import { AuditoriaModule } from '../auditoria/auditoria.module';
import { CarteraModule } from '../cartera/cartera.module';
import { ContactosModule } from '../contactos/contactos.module';
import { PuntosEntregaModule } from '../puntosEntrega/puntos-entrega.module';
import { ClasificacionController } from './controladores/clasificacion.controller';
import { ClasificacionSql } from './repositorios/clasificacion.sql';
import { ClasificacionService } from './servicios/clasificacion.service';
import { ClasificacionRepositorio } from './tipos/clasificacion';

@Module({
  imports: [CarteraModule, ContactosModule, PuntosEntregaModule, AuditoriaModule],
  controllers: [ClasificacionController],
  providers: [ClasificacionService, { provide: ClasificacionRepositorio, useClass: ClasificacionSql }],
})
export class ClasificacionModule {}
