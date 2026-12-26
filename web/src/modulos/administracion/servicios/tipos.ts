import type { Rol } from '../../acceso/contexto/SesionContext';

export type EstadoCuenta = 'HABILITADO' | 'SUSPENDIDO' | 'DESACTIVADO';
export interface Persona { id: number; cuenta: string; nombre: string; rol: Rol; activo: boolean; carteras: string[];
  estado: EstadoCuenta;
  /** De la última vez que entró. null = nunca entró. */
  sesion: 'ACTIVA' | 'CERRADA' | 'EXPIRADA' | null; ultimoIngreso: string | null; ultimaActividad: string | null; cerrada: string | null; ip: string | null; navegador: string | null;
  trabajadorId: number | null; trabajador: string | null; cargo: string | null; area: string | null; trabajadorVigente: boolean | null;
  /** null = entra con Google. */
  erpActivo: boolean | null;
}
export interface CuentaErp { cuenta: string; nombre: string; carteras: number;
  /** Trabajador vigente con ese nombre; null = ya no está en la empresa o es una cuenta compartida. */
  trabajadorId: number | null;
}
export interface Trabajador { id: number; nombre: string; cargo: string; area: string }
export interface Directorio { cuentas: CuentaErp[]; trabajadores: Trabajador[] }
export interface Cartera { codigo: string; nombre: string; activo: boolean; clientes: number; completos: number; conPunto: number; conFoto: number; nuevos: number;
  /** Clientes con la dirección confirmada y con foto. */
  cumplen: number;
}
/** `carteras`: códigos de las que tiene asignadas y con clientes vigentes. `registrados`: clientes que cumplen y terminó esta persona. */
export interface Vendedor { cuenta: string; nombre: string; cargo: string | null; acceso: boolean; carteras: string[]; registrados: number }
export const ROL: Record<Rol, string> = { VENDEDOR: 'Vendedor', SUPERVISOR: 'Supervisor', DISTRIBUCION: 'Distribución', ADMIN: 'Administrador' };
