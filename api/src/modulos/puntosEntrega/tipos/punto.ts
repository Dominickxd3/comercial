import type { Coordenadas } from '../../../comun/tipos/persona';
import type { Registro } from '../../auditoria/tipos/registro';
import type { Apartado } from '../utilidades/correccion';
import type { Evaluacion } from '../utilidades/evaluar-ubicacion';

export type EstadoPunto = 'BORRADOR' | 'CONFIRMADO' | 'OBSERVADO' | 'VALIDADO';

export interface DatosPunto {
  nombre: string;
  direccion: string;
  departamento: string | null;
  provincia: string | null;
  distrito: string | null;
  referencia: string | null;
  horario: string | null;
  /** Observaciones de quien registra; `observacion` es lo que pide corregir quien revisa. */
  notas: string | null;
  punto: Coordenadas | null;
  /** Resultado original de Google; null = se marcó a mano. */
  google: (Coordenadas & { placeId: string | null }) | null;
  /** Dirección que Google da donde quedó el marcador; null = no se consultó. */
  marcador: { direccion: string | null; distrito: string | null } | null;
  /** La persona confirmó que el marcador está bien aunque no coincida con la dirección. */
  diferenciaAceptada: boolean;
  principal: boolean;
}

export interface PuntoGuardado {
  id: number; clienteId: number; nombre: string; direccion: string; departamento: string | null; provincia: string | null;
  distrito: string | null; referencia: string | null; horario: string | null; notas: string | null; latitude: number | null; longitude: number | null;
  googleLatitude: number | null; googleLongitude: number | null; principal: boolean; estado: EstadoPunto; fotos: number;
  direccionMarcador: string | null; distritoMarcador: string | null; evaluacion: Evaluacion;
  /** Lo que se pidió corregir; vacío si no está observado. */
  apartados: Apartado[];
  observacion: string | null; modificado: Date; modificadoPor: string; version: string;
}

export abstract class PuntosRepositorio {
  abstract deCliente(clienteId: number): Promise<Omit<PuntoGuardado, 'evaluacion'>[]>;
  /** Siempre nace como borrador: falta la foto para confirmarlo. */
  abstract crear(datos: DatosPunto, registro: Registro): Promise<number>;
  /** false = otra persona lo cambió antes. */
  abstract actualizar(id: number, version: Buffer, datos: DatosPunto, estado: EstadoPunto, registro: Registro): Promise<boolean>;
  abstract confirmar(id: number, version: Buffer, registro: Registro): Promise<boolean>;
  abstract retirar(id: number, registro: Registro): Promise<boolean>;
  abstract revisar(id: number, version: Buffer, valida: boolean, observacion: string | null, apartados: Apartado[], registro: Registro): Promise<boolean>;
}
