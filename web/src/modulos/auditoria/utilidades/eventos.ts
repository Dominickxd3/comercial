export interface Actividad {
  id: string; fecha: string; evento: string; sobre: 'PUNTO' | 'FOTO' | 'CONTACTO' | 'CLASIFICACION' | null; persona: string | null; cuenta: string | null; rol: string | null; cartera: string | null;
  autor: string | null; clienteId: number | null; cliente: string | null; punto: string | null; detalle: string | null; fotoId: string | null;
  puntoLatitude: number | null; puntoLongitude: number | null; latitude: number | null; longitude: number | null; precisionM: number | null; distanciaM: number | null;
  gps: 'OBTENIDA' | 'DENEGADA' | 'NO_DISPONIBLE' | null; ip: string | null; navegador: string | null; diferencias: { campo: string; antes: string | null; despues: string | null }[];
}
type Tono = 'listo' | 'pendiente' | 'revision' | 'error' | '';

const LEJOS_M = 300;
const ACCESO: Record<string, [string, Tono]> = {
  INGRESO: ['Inició sesión', 'listo'], SALIDA: ['Cerró sesión', ''], SESION_VENCIDA: ['Sesión expirada', ''], SESION_REEMPLAZADA: ['Sesión abierta en otro equipo', 'pendiente'],
  INGRESO_RECHAZADO: ['Ingreso fallido', 'error'], FOTO_RECHAZADA: ['Fotografía bloqueada', 'error'], USUARIO_CREADO: ['Acceso creado', 'revision'], USUARIO_MODIFICADO: ['Acceso modificado', 'revision'],
  CARTERA_ASIGNADA: ['Cartera asignada', 'revision'], CARTERA_RETIRADA: ['Cartera retirada', 'pendiente'], ACCESO_SOLICITADO: ['Pidió acceso', 'pendiente'], ACCESO_NEGADO: ['Solicitud rechazada', 'error'], EXPORTACION: ['Exportó a Excel', ''], CLAVE_MAPA: ['Cambió la clave del mapa', 'pendiente'], PERMISOS_CAMBIADOS: ['Permisos cambiados', 'revision'],
};
const SOBRE = { PUNTO: 'dirección', FOTO: 'fotografía', CONTACTO: 'contacto', CLASIFICACION: 'clasificación' };
const CAMBIO: Record<string, [string, Tono]> = { CREAR: ['Registró', 'listo'], MODIFICAR: ['Actualizó', 'revision'], CONFIRMAR: ['Confirmó', 'listo'], RETIRAR: ['Retiró', 'pendiente'], RESTAURAR: ['Restauró', 'revision'] };

export function describir({ evento, sobre }: Pick<Actividad, 'evento' | 'sobre'>): { texto: string; tono: Tono } {
  if (evento === 'VALIDAR') return { texto: 'Aprobó la dirección', tono: 'listo' };
  if (evento === 'OBSERVAR') return { texto: 'Pidió corregir la dirección', tono: 'pendiente' };
  const [texto, tono] = (sobre ? CAMBIO[evento] : ACCESO[evento]) ?? [evento, '' as const];
  if (sobre === 'CLASIFICACION') return { texto: 'Clasificó al cliente', tono: 'revision' };
  return { texto: sobre ? `${texto} ${SOBRE[sobre]}` : texto, tono };
}

/** Por qué un evento no tiene ubicación. null = sí la tiene. */
export function sinUbicacion({ latitude, gps, evento, sobre }: Pick<Actividad, 'latitude' | 'gps' | 'evento' | 'sobre'>): string | null {
  if (latitude !== null) return null;
  if (gps === 'DENEGADA') return 'La persona no permitió la ubicación.';
  if (gps === 'NO_DISPONIBLE') return 'El equipo no pudo dar la ubicación.';
  if (evento === 'INGRESO' || evento === 'ACCESO_SOLICITADO' || evento === 'INGRESO_RECHAZADO') return 'El equipo no envió su ubicación.';
  return sobre ? 'No se registró la ubicación.' : 'Este evento no registra ubicación.';
}
/** Lejos del punto de entrega aun descontando el margen del GPS. */
export const lejos = ({ distanciaM, precisionM }: Pick<Actividad, 'distanciaM' | 'precisionM'>): boolean => distanciaM !== null && distanciaM - (precisionM ?? 0) > LEJOS_M;
export const metros = (m: number): string => (m < 1_000 ? `${Math.round(m)} m` : `${(m / 1_000).toLocaleString('es-PE', { maximumFractionDigits: 1 })} km`);

const SISTEMAS: [RegExp, string][] = [[/iPhone/, 'iPhone'], [/iPad/, 'iPad'], [/Android/, 'Android'], [/Windows/, 'Windows'], [/Mac OS X/, 'Mac'], [/Linux/, 'Linux']];
// El orden importa: Edge, Opera y Samsung también dicen «Chrome», y Chrome también dice «Safari»
const NAVEGADORES: [RegExp, string][] = [[/Edg/, 'Edge'], [/OPR\//, 'Opera'], [/SamsungBrowser/, 'Samsung Internet'], [/Firefox|FxiOS/, 'Firefox'], [/Chrome|CriOS/, 'Chrome'], [/Safari/, 'Safari']];
/** «Android · Chrome». */
export function dispositivo(navegador: string | null): string {
  if (!navegador) return 'Sin dato';
  const buscar = (lista: [RegExp, string][]) => lista.find(([patron]) => patron.test(navegador))?.[1];
  return [buscar(SISTEMAS), buscar(NAVEGADORES)].filter(Boolean).join(' · ') || 'Otro dispositivo';
}

/** El margen del GPS en palabras: «± 113 m» no lo entiende quien no conoce el término. */
export function exactitud(margenM: number): string {
  const hasta = margenM < 1_000 ? `${Math.max(1, Math.round(margenM))} metros` : `${(margenM / 1_000).toLocaleString('es-PE', { maximumFractionDigits: 1 })} km`;
  const calidad = margenM <= 30 ? 'Exacta' : margenM <= 1_000 ? 'Aproximada' : 'Poco exacta';
  return `${calidad}: la persona pudo estar hasta a ${hasta} del punto marcado`;
}
