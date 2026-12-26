import { Module } from '@nestjs/common';

import { AuditoriaModule } from '../auditoria/auditoria.module';
import { CarteraModule } from '../cartera/cartera.module';
import { ContactosModule } from '../contactos/contactos.module';
import { PuntosEntregaModule } from '../puntosEntrega/puntos-entrega.module';
import { FotosController } from './controladores/fotos.controller';
import { AnalizadorDefender } from './repositorios/analizador.defender';
import { FotosDisco } from './repositorios/fotos.disco';
import { FotosSql } from './repositorios/fotos.sql';
import { FotosService } from './servicios/fotos.service';
import { AnalizadorFotos, FotosAlmacen, FotosRepositorio } from './tipos/foto';

@Module({
  imports: [CarteraModule, ContactosModule, PuntosEntregaModule, AuditoriaModule],
  controllers: [FotosController],
  providers: [FotosService, { provide: FotosRepositorio, useClass: FotosSql }, { provide: FotosAlmacen, useClass: FotosDisco },
    { provide: AnalizadorFotos, useClass: AnalizadorDefender }],
})
export class EvidenciasModule {}
