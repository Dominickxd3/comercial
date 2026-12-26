import type { ClienteLista, EstadoPunto, Filtro, Tipo } from '../tipos/cliente';

export const TIPO: Record<Tipo, string> = { DIRECTO: 'Directo', TERCERO: 'Tercero', PRINCIPAL: 'Principal', OTRO: 'Otro', SIN_CLASIFICAR: 'Sin clasificar' };

export const ESTADO: Record<EstadoPunto, { texto: string; tono: string }> = {
  BORRADOR: { texto: 'Falta confirmar', tono: 'pendiente' },
  CONFIRMADO: { texto: 'Por validar', tono: 'revision' },
  OBSERVADO: { texto: 'Observado', tono: 'observado' },
  VALIDADO: { texto: 'Validado', tono: 'listo' },
};

export const FILTROS: { id: Filtro; texto: string; revisor?: boolean }[] = [
  { id: 'pendientes', texto: 'Pendientes' },
  { id: 'nuevos', texto: 'Nuevos' },
  { id: 'observados', texto: 'Observados' },
  { id: 'sin_punto', texto: 'Sin ubicación' },
  { id: 'sin_foto', texto: 'Sin foto' },
  { id: 'sin_contacto', texto: 'Sin contacto' },
  { id: 'sin_clasificar', texto: 'Sin clasificar' },
  { id: 'sin_principal', texto: 'Terceros sin principal' },
  { id: 'por_validar', texto: 'Por validar', revisor: true },
  { id: 'incompletos', texto: 'Empezados sin terminar' },
  { id: 'sin_actividad', texto: 'Sin actividad de registro' },
  { id: 'duplicados', texto: 'Posibles duplicados' },
  { id: 'completos', texto: 'Completos' },
  { id: 'todos', texto: 'Todos' },
];

export type Situacion = 'registrado' | 'sinRegistrar' | 'observado';
/** Las tres columnas de la lista. Una dirección sin confirmar todavía es pendiente. */
export function situaciones(cliente: Pick<ClienteLista, 'observado' | 'sinPunto' | 'porConfirmar' | 'sinFoto' | 'sinContacto'>): Record<'Ubicación' | 'Fotos' | 'Contacto', Situacion> {
  const falta = (pendiente: boolean): Situacion => (pendiente ? 'sinRegistrar' : 'registrado');
  return { Ubicación: cliente.observado ? 'observado' : falta(cliente.sinPunto || cliente.porConfirmar), Fotos: falta(cliente.sinFoto), Contacto: falta(cliente.sinContacto) };
}
