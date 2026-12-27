import { Body, Controller, Get, HttpCode, Param, Post, Put } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import type { Persona } from '../../../comun/tipos/persona';
import { parseId } from '../../../comun/validaciones/campos';
import { SoloRoles, Yo } from '../../acceso/guardias/sesion.guard';
import { AdministracionService } from '../servicios/administracion.service';
import { SolicitudesService } from '../servicios/solicitudes.service';
import { parseCuenta, parseEstado, parseUsuarioCambio, parseUsuarioNuevo } from '../validaciones/usuario.validacion';

@ApiTags('administracion')
@SoloRoles('ADMIN')
@Controller('administracion')
export class AdministracionController {
  constructor(private readonly administracion: AdministracionService, private readonly solicitudes: SolicitudesService) {}

  @Get('usuarios')
  @ApiOperation({ summary: 'Personas con acceso al portal y sus carteras' })
  async usuarios() { return { usuarios: await this.administracion.usuarios() }; }

  @Post('usuarios')
  @ApiOperation({ summary: 'Dar acceso al portal' })
  async crear(@Yo() yo: Persona, @Body() body: unknown) { return { id: await this.administracion.crear(yo, parseUsuarioNuevo(body)) }; }

  @Put('usuarios/:id')
  @ApiOperation({ summary: 'Cambiar rol, carteras o acceso' })
  async actualizar(@Yo() yo: Persona, @Param('id') id: string, @Body() body: unknown) {
    await this.administracion.actualizar(yo, parseId(id, 'La persona'), parseUsuarioCambio(body));
    return { success: true };
  }

  @Post('usuarios/:id/estado')
  @HttpCode(200)
  @ApiOperation({ summary: 'Habilitar, suspender o desactivar una cuenta. No existe eliminar: se conserva la trazabilidad' })
  async estado(@Yo() yo: Persona, @Param('id') id: string, @Body() body: unknown) {
    await this.administracion.cambiarEstado(yo, parseId(id, 'La persona'), parseEstado(body));
    return { success: true };
  }

  @Post('usuarios/:id/cerrar-sesion')
  @HttpCode(200)
  @ApiOperation({ summary: 'Cerrar la sesión abierta de otra persona' })
  async cerrarSesion(@Yo() yo: Persona, @Param('id') id: string) {
    await this.administracion.cerrarSesion(yo, parseId(id, 'La persona'));
    return { success: true };
  }

  @Get('solicitudes')
  @ApiOperation({ summary: 'Quiénes quisieron ingresar y todavía no tienen acceso' })
  async pendientes() { return { solicitudes: await this.solicitudes.pendientes() }; }

  @Post('solicitudes/rechazar')
  @HttpCode(200)
  @ApiOperation({ summary: 'Rechazar una solicitud de acceso. Para aceptarla se da acceso con POST usuarios' })
  async rechazar(@Yo() yo: Persona, @Body() body: unknown) {
    await this.solicitudes.negar(yo, parseCuenta(body));
    return { success: true };
  }

  @Get('directorio')
  @ApiOperation({ summary: 'Usuarios del ERP sin acceso y trabajadores vigentes, para dar de alta' })
  directorio() { return this.administracion.directorio(); }

  @Get('vendedores')
  @ApiOperation({ summary: 'Vendedores con las carteras que tienen asignadas' })
  async vendedores() { return { vendedores: await this.administracion.vendedores() }; }

  @Get('carteras')
  @ApiOperation({ summary: 'Carteras del ERP con su avance' })
  async carteras() { return { carteras: await this.administracion.carteras() }; }
}
