import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';

import type { Persona } from '../../../comun/tipos/persona';
import { AdministracionRepositorio, type CambioEstado, type CuentaDirectorio, type UsuarioCambio, type UsuarioNuevo, type Vendedor } from '../tipos/usuario';
import { trabajadorDe } from '../utilidades/trabajador-de-cuenta';
import { vendedoresDe } from '../utilidades/vendedores';

/** Altas, roles y carteras de quienes entran al portal. */
@Injectable()
export class AdministracionService {
  constructor(private readonly datos: AdministracionRepositorio) {}

  usuarios() { return this.datos.usuarios(); }
  carteras() { return this.datos.carteras(); }

  /** El ERP deja activas cuentas de gente que ya salió: cada cuenta va con su trabajador vigente, o null si no lo tiene. */
  async directorio() {
    const { cuentas, trabajadores } = await this.datos.directorio();
    return { trabajadores, cuentas: cuentas.map((cuenta): CuentaDirectorio => {
      const trabajador = trabajadorDe(cuenta.nombre, trabajadores);
      return { ...cuenta, trabajadorId: trabajador?.id ?? null, cargo: trabajador?.cargo ?? null };
    }) };
  }

  async vendedores(): Promise<Vendedor[]> {
    const [usuarios, { cuentas }, filas, registros] = await Promise.all(
      [this.datos.usuarios(), this.directorio(), this.datos.carterasErp(), this.datos.registrados()]);
    const marcadas = new Map<string, string[]>();
    for (const { cuenta, codigo } of filas) marcadas.set(cuenta, [...marcadas.get(cuenta) ?? [], codigo]);
    return vendedoresDe(usuarios, cuentas, marcadas, new Map(registros.map(({ id, clientes }) => [id, clientes])));
  }

  async crear(yo: Persona, { cuenta, nombre, rol, carteras, trabajadorId: elegido, sinTrabajador }: UsuarioNuevo): Promise<number> {
    const enErp = cuenta.includes('@') ? null : await this.datos.nombreErp(cuenta);
    if (!cuenta.includes('@') && !enErp) throw new BadRequestException('Ese usuario no existe o está inactivo en el ERP.');
    const trabajadorId = elegido ?? (enErp ? trabajadorDe(enErp, (await this.datos.directorio()).trabajadores)?.id ?? null : null);
    if (enErp && trabajadorId === null && !sinTrabajador) {
      throw new BadRequestException('Esa cuenta no corresponde a ningún trabajador vigente. Elige el trabajador o confirma que es una cuenta compartida.');
    }
    await this.exigirTrabajador(trabajadorId);
    const id = await this.datos.crear({ cuenta, nombre: nombre ?? enErp ?? cuenta, rol, carteras, trabajadorId }, yo.cuenta);
    if (!id) throw new ConflictException('Esa cuenta ya está registrada.');
    return id;
  }

  async actualizar(yo: Persona, id: number, cambio: UsuarioCambio): Promise<void> {
    // Así siempre queda al menos un administrador
    if (id === yo.id && (!cambio.activo || cambio.rol !== 'ADMIN')) {
      throw new ConflictException('No puedes quitarte tu propio acceso de administrador. Pídelo a otro administrador.');
    }
    // Quitar el acceso siempre se puede, aunque el trabajador ya esté cesado
    if (cambio.activo) await this.exigirTrabajador(cambio.trabajadorId);
    if (!await this.datos.actualizar(id, cambio, yo.cuenta)) throw new NotFoundException('La persona no está registrada.');
  }

  async cambiarEstado(yo: Persona, id: number, cambio: CambioEstado): Promise<void> {
    if (id === yo.id) throw new ConflictException('No puedes cambiar el estado de tu propia cuenta. Pídelo a otro administrador.');
    if (cambio.estado === 'SUSPENDIDO' && !await this.datos.admiteSuspender()) {
      throw new ConflictException('Para suspender falta ejecutar el script 010 en la base. Mientras tanto puedes desactivar la cuenta.');
    }
    if (cambio.estado === 'HABILITADO') {
      const persona = (await this.datos.usuarios()).find((usuario) => usuario.id === id);
      if (persona) await this.exigirTrabajador(persona.trabajadorId);
    }
    if (!await this.datos.cambiarEstado(id, cambio, yo.cuenta)) throw new NotFoundException('La persona no está registrada.');
  }

  async cerrarSesion(yo: Persona, id: number): Promise<void> {
    if (id === yo.id) throw new ConflictException('Para cerrar tu propia sesión usa «Cerrar sesión» en tu cuenta.');
    if (!await this.datos.cerrarSesion(id, yo.cuenta)) throw new ConflictException('Esa persona ya no tiene una sesión abierta.');
  }

  private async exigirTrabajador(id: number | null): Promise<void> {
    if (id !== null && !await this.datos.trabajadorVigente(id)) throw new BadRequestException('Ese trabajador ya no está vigente en el ERP.');
  }
}
