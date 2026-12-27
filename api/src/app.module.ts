import { All, Controller, Get, Module, NotFoundException, Req } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ApiExcludeController } from '@nestjs/swagger';
import { ThrottlerModule } from '@nestjs/throttler';
import { join } from 'node:path';

import { DatabaseModule } from './baseDatos/database.module';
import { LimitePeticionesGuard } from './comun/http/limite-peticiones.guard';
import configuracion from './configuracion/configuracion';
import { AccesoModule } from './modulos/acceso/acceso.module';
import { noExiste, type Peticion, Publico, SesionGuard } from './modulos/acceso/guardias/sesion.guard';
import { AdministracionModule } from './modulos/administracion/administracion.module';
import { AuditoriaModule } from './modulos/auditoria/auditoria.module';
import { CarteraModule } from './modulos/cartera/cartera.module';
import { ClasificacionModule } from './modulos/clasificacion/clasificacion.module';
import { ConsumoMapasModule } from './modulos/consumoMapas/consumo-mapas.module';
import { ContactosModule } from './modulos/contactos/contactos.module';
import { EvidenciasModule } from './modulos/evidencias/evidencias.module';
import { PermisosModule } from './modulos/permisos/permisos.module';
import { PuntosEntregaModule } from './modulos/puntosEntrega/puntos-entrega.module';
import { ReportesModule } from './modulos/reportes/reportes.module';
import { RevisionModule } from './modulos/revision/revision.module';
import { SincronizacionModule } from './modulos/sincronizacion/sincronizacion.module';
import { SinConexionModule } from './modulos/sinConexion/sin-conexion.module';
import { TiempoRealModule } from './modulos/tiempoReal/tiempo-real.module';

@Publico()
@Controller('salud')
class SaludController {
  @Get()
  salud() { return { estado: 'ok' }; }
}

/** Lo que no existe también pide sesión: desde fuera, una ruta real y una inventada responden igual. */
@ApiExcludeController()
@Controller()
class RutaDesconocidaController {
  @All('*')
  noExiste(@Req() request: Peticion): never { throw new NotFoundException(noExiste(request)); }
}

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, load: [configuracion], envFilePath: join(__dirname, '../.env') }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 300 }]),
    DatabaseModule, AccesoModule, CarteraModule, ClasificacionModule, PuntosEntregaModule, ContactosModule, EvidenciasModule, AuditoriaModule, AdministracionModule, TiempoRealModule, SinConexionModule,
    RevisionModule, ReportesModule, SincronizacionModule, ConsumoMapasModule, PermisosModule,
  ],
  controllers: [SaludController, RutaDesconocidaController],
  providers: [
    { provide: APP_GUARD, useClass: LimitePeticionesGuard },
    { provide: APP_GUARD, useClass: SesionGuard },
  ],
})
export class AppModule {}
