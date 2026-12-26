export type Tipo = 'DIRECTO' | 'TERCERO' | 'PRINCIPAL' | 'OTRO' | 'SIN_CLASIFICAR';
export type EstadoPunto = 'BORRADOR' | 'CONFIRMADO' | 'OBSERVADO' | 'VALIDADO';
/** Lo que se puede pedir corregir por separado. */
export type Apartado = 'ubicacion' | 'fotografias' | 'contactos';
export type Filtro = 'todos' | 'pendientes' | 'nuevos' | 'sin_punto' | 'sin_foto' | 'sin_contacto' | 'observados' | 'sin_clasificar' | 'sin_principal' | 'por_validar' | 'sin_actividad' | 'incompletos' | 'duplicados' | 'completos';

export interface ClienteLista {
  id: number; nombre: string; documento: string | null; tipo: Tipo; principal: string | null; cartera: string | null;
  puntos: number; fotos: number; contactos: number; nuevo: boolean; sinPunto: boolean; porConfirmar: boolean; observado: boolean;
  sinFoto: boolean; sinContacto: boolean; sinPrincipal: boolean; completo: boolean; ultimoCambio: string | null;
}
export interface Cliente {
  id: number; nombre: string; documento: string | null; tipo: Tipo; cartera: string | null; supervisor: string | null;
  principalId: number | null; principal: string | null; nuevo: boolean; completo: boolean; direccionGuia: string | null; direccionFiscal: string | null;
  telefono1: string | null; telefono2: string | null; correo1: string | null; correo2: string | null;
  contacto1: string | null; contacto2: string | null; latitudErp: number | null; longitudErp: number | null;
}
/** `tipos` no trae los que están en cero. */
export interface Resumen { conteos: Record<Filtro, number>; tipos?: { tipo: Tipo; clientes: number }[]; sincronizado: string | null }
/** `codigo` 'sin' y nombre null: clientes que el ERP no asignó a ninguna cartera. */
export interface Cartera { codigo: string; nombre: string | null; clientes: number; nuevos: number; completos: number }
/** `carteras`: códigos de las que tiene asignadas y con clientes vigentes. */
export interface Vendedor { cuenta: string; nombre: string; cargo: string | null; acceso: boolean; carteras: string[]; registrados: number }
export interface Evaluacion { estado: 'COINCIDE' | 'REVISAR' | 'SIN_COMPARAR'; metros: number | null; motivos: string[] }
export interface Punto {
  id: number; nombre: string; direccion: string; departamento: string | null; provincia: string | null; distrito: string | null;
  referencia: string | null; horario: string | null; notas: string | null; latitude: number | null; longitude: number | null;
  googleLatitude: number | null; googleLongitude: number | null; principal: boolean; estado: EstadoPunto; fotos: number;
  /** Lo que no cuadra entre el marcador y la dirección. */
  evaluacion?: Evaluacion; direccionMarcador: string | null; distritoMarcador: string | null;
  /** Lo que se pidió corregir. */
  apartados?: Apartado[];
  observacion: string | null; modificado: string; modificadoPor: string; version: string;
  /** Guardado en este equipo, todavía sin subir. */
  porSubir?: boolean;
}
export interface Contacto {
  id: number; puntoId: number | null; nombre: string; cargo: string | null; telefono: string | null; whatsapp: string | null; correo: string | null; porSubir?: boolean;
}
export interface Foto { id: string; puntoId: number; tipo: 'CLIENTE' | 'FACHADA' | 'ACCESO' | 'REFERENCIA' | 'INTERIOR' | 'OTRA'; origen: 'CAMARA' | 'GALERIA'; subida: string; subidaPor: string;
  /** Foto guardada en este equipo, todavía sin subir. */
  url?: string;
}
export interface Cambio { id: string; fecha: string; operacion: string; usuario: string; motivo: string | null; sobre: 'PUNTO' | 'CONTACTO' | 'FOTO' | 'CLASIFICACION'; nombre: string | null;
  diferencias?: { campo: string; antes: string | null; despues: string | null }[];
  /** Desde dónde se guardó. Solo le llega al administrador. */
  equipo?: { gps: 'OBTENIDA' | 'DENEGADA' | 'NO_DISPONIBLE' | null; latitude: number | null; longitude: number | null; precisionM: number | null };
}
