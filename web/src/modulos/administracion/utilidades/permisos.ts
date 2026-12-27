import type { Permiso, Rol } from '../../acceso/contexto/SesionContext';

export interface OpcionPermiso { id: Permiso; activo: boolean; delRol: boolean }
export interface PersonaPermisos { id: number; cuenta: string; nombre: string; rol: Rol; permisos: OpcionPermiso[] }
export interface Detalle { id: Permiso; texto: string; nota: string; /** Sin este otro no sirve. */ necesita?: Permiso }
export interface Grupo { titulo: string; icono: string; permisos: Detalle[] }

export const GRUPOS: Grupo[] = [
  { titulo: 'Pantallas', icono: 'pi-desktop', permisos: [
    { id: 'MAPA', texto: 'Mapa', nota: 'Direcciones confirmadas de sus clientes' },
    { id: 'REVISION', texto: 'Revisión', nota: 'Direcciones que esperan aprobación' },
    { id: 'REPORTES', texto: 'Reportes', nota: 'Avance de cada persona en sus carteras' },
    { id: 'HISTORIAL', texto: 'Historial', nota: 'Quién cambió qué y cuándo' },
  ] },
  { titulo: 'Ubicación', icono: 'pi-map-marker', permisos: [
    { id: 'UBI_CREAR', texto: 'Registrar', nota: 'Dirección y marcador por primera vez, u otro punto' },
    { id: 'UBI_CAMBIAR', texto: 'Cambiar', nota: 'Mover el marcador o corregir la dirección' },
    { id: 'UBI_QUITAR', texto: 'Quitar', nota: 'Retirar un punto cuando hay varios' },
  ] },
  { titulo: 'Fotografías', icono: 'pi-camera', permisos: [
    { id: 'FOTO_AGREGAR', texto: 'Agregar', nota: 'Tomarla o elegirla de la galería' },
    { id: 'FOTO_QUITAR', texto: 'Quitar', nota: 'Retirar una foto; con «Agregar», cambiarla' },
  ] },
  { titulo: 'Contactos', icono: 'pi-user', permisos: [
    { id: 'CONT_CREAR', texto: 'Agregar', nota: 'Nombre, cargo y teléfonos; antes va la foto' },
    { id: 'CONT_CAMBIAR', texto: 'Cambiar', nota: 'Corregir un contacto guardado' },
    { id: 'CONT_QUITAR', texto: 'Quitar', nota: 'Retirarlo; su historial se conserva' },
  ] },
  { titulo: 'Tipo de cliente', icono: 'pi-tag', permisos: [{ id: 'CLASIFICAR', texto: 'Cambiar', nota: 'Directo, tercero o principal, y de quién depende' }] },
  { titulo: 'Aprobación', icono: 'pi-check-circle', permisos: [
    { id: 'APROBAR', texto: 'Aprobar', nota: 'Dar por buena una dirección' },
    { id: 'CORREGIR', texto: 'Pedir corrección', nota: 'Devolverla diciendo qué falta' },
  ] },
  { titulo: 'Excel', icono: 'pi-file-excel', permisos: [
    { id: 'XLS_CLIENTES', texto: 'Clientes', nota: 'Descargar la lista de sus clientes' },
    { id: 'XLS_REPORTES', texto: 'Reportes', nota: 'Descargar el avance; necesita ver Reportes', necesita: 'REPORTES' },
  ] },
  { titulo: 'Tiempo real', icono: 'pi-bell', permisos: [
    { id: 'AVISOS', texto: 'Avisos', nota: 'Con sonido, en el momento' },
    { id: 'EN_VIVO', texto: 'Pantallas al día', nota: 'Se actualizan solas con cada cambio' },
  ] },
];

export const personalizado = ({ permisos }: PersonaPermisos): boolean => permisos.some(({ activo, delRol }) => activo !== delRol);

/** Los grupos con lo que se le puede dar a esa persona. */
export const gruposDe = ({ permisos }: PersonaPermisos): Grupo[] => GRUPOS
  .map((grupo) => ({ ...grupo, permisos: grupo.permisos.filter(({ id }) => permisos.some((uno) => uno.id === id)) })).filter((grupo) => grupo.permisos.length > 0);

/** Prende o apaga, y apaga lo que dependía de lo apagado. */
export function cambiar(elegidos: Permiso[], ids: Permiso[], activo: boolean): Permiso[] {
  const quedan = activo ? [...new Set([...elegidos, ...ids])] : elegidos.filter((uno) => !ids.includes(uno));
  const sobra = GRUPOS.flatMap(({ permisos }) => permisos).filter(({ necesita }) => necesita && !quedan.includes(necesita)).map(({ id }) => id);
  return quedan.filter((uno) => !sobra.includes(uno));
}

export interface Resumen { titulo: string; estado: 'todo' | 'parte' | 'nada'; texto: string }

/** Una celda por grupo: «Todo», lo que sí puede («Agregar, cambiar») o «No». */
export function resumenDe(persona: PersonaPermisos): Resumen[] {
  const activos = new Set(persona.permisos.filter(({ activo }) => activo).map(({ id }) => id));
  const suyos = gruposDe(persona);
  return GRUPOS.map(({ titulo }) => {
    const permisos = suyos.find((grupo) => grupo.titulo === titulo)?.permisos ?? [];
    const puede = permisos.filter(({ id }) => activos.has(id)).map(({ texto }, i) => (i === 0 ? texto : texto.toLowerCase()));
    if (puede.length === 0) return { titulo, estado: 'nada', texto: 'No' };
    return puede.length === permisos.length ? { titulo, estado: 'todo', texto: permisos.length === 1 ? 'Sí' : 'Todo' } : { titulo, estado: 'parte', texto: puede.join(', ') };
  });
}
