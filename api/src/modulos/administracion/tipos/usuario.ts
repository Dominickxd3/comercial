import type { Rol } from '../../../comun/tipos/persona';

export interface UsuarioNuevo { cuenta: string; nombre: string | null; rol: Rol; carteras: string[]; trabajadorId: number | null;
  /** El administrador confirmó que la cuenta no es de un trabajador vigente (por ejemplo, una cuenta compartida). */
  sinTrabajador: boolean;
}
export interface AltaUsuario extends Omit<UsuarioNuevo, 'sinTrabajador'> { nombre: string }
export interface UsuarioCambio { rol: Rol; activo: boolean; carteras: string[]; trabajadorId: number | null }
/** La cuenta (si puede entrar) y la sesión (si ya entró) son cosas distintas. */
export const ESTADOS_CUENTA = ['HABILITADO', 'SUSPENDIDO', 'DESACTIVADO'] as const;
export type EstadoCuenta = typeof ESTADOS_CUENTA[number];
export interface CambioEstado { estado: EstadoCuenta; motivo: string | null }
/** Usuarios activos del ERP que aún no tienen acceso, y trabajadores vigentes. */
export interface CuentaErp { cuenta: string; nombre: string; carteras: number }
export interface Trabajador { id: number; nombre: string; cargo: string; area: string }
export interface CuentaDirectorio extends CuentaErp { trabajadorId: number | null; cargo: string | null }
/** Alguien que comprobó su identidad al ingresar y todavía no tiene acceso. `directa`: basta aceptarla, sin elegir nada. */
export interface Solicitud { cuenta: string; nombre: string; fecha: Date; navegador: string | null; google: boolean; cargo: string | null; carteras: number; trabajadorId: number | null; directa: boolean }
export interface UsuarioPortal {
  id: number; cuenta: string; nombre: string; rol: Rol; activo: boolean; estado: EstadoCuenta; trabajadorId: number | null; cargo: string | null; carteras: string[];
  /** null = no está en el ERP (cuenta de Google). */
  erpActivo: boolean | null;
  /** null = sin trabajador enlazado. */
  trabajadorVigente: boolean | null;
}
/** `registrados`: clientes que cumplen (dirección confirmada y foto) y terminó esta persona. */
export interface Vendedor { cuenta: string; nombre: string; cargo: string | null; acceso: boolean; carteras: string[]; registrados: number }
export interface Directorio { cuentas: CuentaErp[]; trabajadores: Trabajador[] }

export abstract class AdministracionRepositorio {
  abstract usuarios(): Promise<UsuarioPortal[]>;
  abstract carteras(): Promise<object[]>;
  /** Carteras con clientes vigentes que tiene marcadas cada cuenta activa del ERP. */
  abstract carterasErp(): Promise<{ cuenta: string; codigo: string }[]>;
  /** Por persona, los clientes que cumplen y cuya última foto necesaria subió ella. */
  abstract registrados(): Promise<{ id: number; clientes: number }[]>;
  abstract directorio(): Promise<Directorio>;
  abstract trabajadorVigente(id: number): Promise<boolean>;
  abstract nombreErp(usuario: string): Promise<string | null>;
  /** null = la cuenta ya existe. */
  abstract crear(datos: AltaUsuario, autor: string): Promise<number | null>;
  /** false = la persona no existe. Al suspender o desactivar se cierra su sesión. */
  abstract cambiarEstado(id: number, cambio: CambioEstado, autor: string): Promise<boolean>;
  /** false = no tenía sesión abierta. */
  abstract cerrarSesion(id: number, autor: string): Promise<boolean>;
  /** La base ya tiene la columna del script 010. */
  abstract admiteSuspender(): Promise<boolean>;
  abstract actualizar(id: number, cambio: UsuarioCambio, autor: string): Promise<boolean>;
}
