import type { OrigenPeticion, Permiso, Persona, Rol } from '../../../comun/tipos/persona';
import type { PuntoEquipo } from '../../auditoria/tipos/registro';

/** Cuánto vale una sesión, y cuánto aguanta sin uso. */
export const DURACION_S = 12 * 3_600;
export const INACTIVIDAD_MIN = 4 * 60;

export interface CuentaPortal { id: number; nombre: string; rol: Rol; activo: boolean }
export interface SesionPrevia { inicio: Date; ultimaActividad: Date; navegador: string | null }
/** NEGADA: un administrador ya la rechazó; no se le vuelve a avisar. */
export type EstadoSolicitud = 'ENVIADA' | 'EN_ESPERA' | 'NEGADA';
export type MotivoCierre = 'SALIDA' | 'REEMPLAZADA' | 'VENCIDA' | 'REVOCADA';
export type EstadoSesion = { usuario: Persona & { ultimoIngreso: Date | null } } | { usuario: null; motivo: MotivoCierre | null };
/** Una sesión que sigue valiendo, con lo que su persona puede hacer en este momento. */
export interface SesionAbierta { inicio: Date; rol: Rol; permisos: Permiso[] }
export interface AperturaSesion {
  usuarioId: number; cuenta: string; sesion: string; reemplazar: boolean; inactividadMin: number; origen: OrigenPeticion; equipo: PuntoEquipo;
}

/** Contrato de acceso a datos: el servicio no conoce SQL Server. */
export abstract class SesionesRepositorio {
  /** Nombre de la persona si el usuario y la contraseña del ERP son correctos. */
  abstract credencialesErp(usuario: string, clave: string): Promise<string | null>;
  abstract cuenta(cuenta: string): Promise<CuentaPortal | null>;
  /** Abre la sesión, o devuelve la que ya está abierta si no se pidió reemplazarla. */
  abstract abrir(apertura: AperturaSesion): Promise<SesionPrevia | null>;
  /** `usar`: cuenta como actividad. Lo que la página pide sola no la cuenta, o una sesión olvidada nunca vencería. */
  abstract vigente(sesion: string, inactividadMin: number, usar: boolean): Promise<EstadoSesion>;
  abstract abiertas(inactividadMin: number): Promise<Map<string, SesionAbierta>>;
  /** Cierra las que pasaron el tiempo permitido y lo deja en la auditoría. */
  abstract vencer(inactividadMin: number, duracionS: number): Promise<void>;
  abstract cerrar(usuario: Persona, origen: OrigenPeticion): Promise<void>;
  /** Pide acceso para quien ya comprobó su identidad. Repetir el intento no crea otra solicitud. */
  abstract solicitar(cuenta: string, nombre: string, origen: OrigenPeticion, equipo: PuntoEquipo): Promise<EstadoSolicitud>;
  abstract anotarRechazo(cuenta: string, detalle: string, origen: OrigenPeticion, equipo: PuntoEquipo): Promise<void>;
}
