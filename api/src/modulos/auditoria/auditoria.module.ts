import { Module } from '@nestjs/common';

import { CarteraModule } from '../cartera/cartera.module';
import { AuditoriaController } from './controladores/auditoria.controller';
import { AuditoriaSql } from './repositorios/auditoria.sql';
import { TransaccionCambios } from './repositorios/transaccion-cambios';
import { AuditoriaService } from './servicios/auditoria.service';
import { AuditoriaRepositorio } from './tipos/registro';

@Module({
  imports: [CarteraModule],
  controllers: [AuditoriaController],
  providers: [AuditoriaService, TransaccionCambios, { provide: AuditoriaRepositorio, useClass: AuditoriaSql }],
  exports: [TransaccionCambios],
})
export class AuditoriaModule {}
