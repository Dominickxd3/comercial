import type { Coordenadas, OrigenPeticion, Persona } from '../../../comun/tipos/persona';

export type Operacion = 'CREAR' | 'MODIFICAR' | 'CONFIRMAR' | 'OBSERVAR' | 'VALIDAR' | 'RETIRAR' | 'RESTAURAR';

/** Dónde estaba el equipo al guardar, según el navegador. */
export interface PuntoEquipo {
  estado: 'OBTENIDA' | 'DENEGADA' | 'NO_DISPONIBLE';
  punto: Coordenadas | null;
  precisionM: number | null;
}

/** Quién guarda y desde dónde. */
export interface Contexto { yo: Persona; origen: OrigenPeticion; equipo: PuntoEquipo; motivo: string | null }

/** Un cambio y su contexto. Se guarda en la misma transacción que el dato. */
export interface Registro extends Contexto {
  clienteId: number;
  operacion: Operacion;
  anteriores: object | null;
  nuevos: object | null;
  puntoAnterior?: Coordenadas | null;
  puntoGoogle?: Coordenadas | null;
  puntoNuevo?: Coordenadas | null;
}

export interface FilaHistorial {
  id: string; fecha: Date; operacion: Operacion; usuario: string; motivo: string | null; sobre: string; nombre: string | null;
  anteriores: string | null; nuevos: string | null; latAntes: number | null; lonAntes: number | null; latNueva: number | null; lonNueva: number | null;
  gps: PuntoEquipo['estado'] | null; latitude: number | null; longitude: number | null; precisionM: number | null;
}

export const GRUPOS = ['TODOS', 'INGRESOS', 'UBICACIONES', 'FOTOS', 'CONTACTOS', 'CLASIFICACION', 'REVISIONES', 'PERMISOS', 'RECHAZOS'] as const;
export interface FiltroActividad {
  grupo: (typeof GRUPOS)[number]; buscar: string | null; pagina: number;
  /** `hasta` no se incluye. */
  desde: Date | null; hasta: Date | null;
  usuario: number | null; cliente: number | null;
}
export interface FilaActividad {
  id: string; fecha: Date; evento: string; sobre: string | null; persona: string | null; cuenta: string | null; rol: string | null; cartera: string | null; autor: string | null;
  clienteId: number | null; cliente: string | null; punto: string | null; detalle: string | null; fotoId: string | null;
  anteriores: string | null; nuevos: string | null; latAntes: number | null; lonAntes: number | null;
  puntoLatitude: number | null; puntoLongitude: number | null; latitude: number | null; longitude: number | null;
  precisionM: number | null; distanciaM: number | null; gps: string | null; ip: string | null; navegador: string | null;
}

export abstract class AuditoriaRepositorio {
  abstract historial(clienteId: number): Promise<FilaHistorial[]>;
  abstract actividad(filtro: FiltroActividad): Promise<{ total: number; filas: FilaActividad[] }>;
  /** Un cambio del historial de un cliente, con todo su contexto. */
  abstract cambio(id: number): Promise<FilaActividad | null>;
  /** Sin paginar, hasta el tope, y lo deja anotado en la auditoría. */
  abstract exportar(yo: Persona, filtro: FiltroActividad, origen: OrigenPeticion): Promise<FilaActividad[]>;
  abstract resumen(): Promise<object>;
}
