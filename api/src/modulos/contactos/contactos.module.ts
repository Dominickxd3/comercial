import { Module } from '@nestjs/common';

import { AuditoriaModule } from '../auditoria/auditoria.module';
import { CarteraModule } from '../cartera/cartera.module';
import { PuntosEntregaModule } from '../puntosEntrega/puntos-entrega.module';
import { ContactosController } from './controladores/contactos.controller';
import { ContactosSql } from './repositorios/contactos.sql';
import { ContactosService } from './servicios/contactos.service';
import { ContactosRepositorio } from './tipos/contacto';

@Module({
  imports: [CarteraModule, PuntosEntregaModule, AuditoriaModule],
  controllers: [ContactosController],
  providers: [ContactosService, { provide: ContactosRepositorio, useClass: ContactosSql }],
  exports: [ContactosService],
})
export class ContactosModule {}
