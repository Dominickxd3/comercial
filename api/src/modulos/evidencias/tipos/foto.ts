import type { Contexto, Registro } from '../../auditoria/tipos/registro';

export interface DatosFoto { tipo: string; origen: string }
export interface FotoGuardada extends DatosFoto { id: string; puntoId: number; clienteId: number; subida: Date; subidaPor: string;
  /** false = fue reemplazada o retirada. */
  activa: boolean; retirada: Date | null; retiradaPor: string | null;
}
export interface FotoNueva extends DatosFoto { id: string; puntoId: number; bytes: number; sha256: string; subida: Date }
/** Con qué se ubica el archivo de una foto: el día, el cliente y qué muestra. */
export interface ArchivoFoto { id: string; tipo: string; subida: Date; cliente: string }

export type Analisis = 'LIMPIA' | 'INFECTADA' | 'SIN_ANTIVIRUS';
export abstract class AnalizadorFotos { abstract analizar(contenido: Buffer): Promise<Analisis> }

export abstract class FotosRepositorio {
  /** Deja en la auditoría que alguien envió un archivo peligroso. */
  abstract anotarRechazo(contexto: Contexto, detalle: string): Promise<void>;
  abstract deCliente(clienteId: number): Promise<FotoGuardada[]>;
  /** Las vigentes y las anteriores, de la más nueva a la más antigua. */
  abstract versiones(clienteId: number): Promise<FotoGuardada[]>;
  /** También devuelve las retiradas: ver `activa`. */
  abstract foto(id: string): Promise<FotoGuardada | null>;
  /** Nombre del cliente para su carpeta; con su documento si otro cliente se llama igual. */
  abstract nombreCliente(clienteId: number): Promise<string>;
  abstract crear(foto: FotoNueva, registro: Registro): Promise<void>;
  abstract retirar(id: string, puntoId: number, registro: Registro): Promise<boolean>;
}

export abstract class FotosAlmacen {
  abstract guardar(foto: ArchivoFoto, contenido: Buffer): Promise<void>;
  abstract leer(foto: ArchivoFoto): Promise<Buffer | null>;
  abstract quitar(foto: ArchivoFoto): Promise<void>;
}
