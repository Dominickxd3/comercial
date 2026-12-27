import { nombreCorto } from '../formato/nombre';

/** `hijas` se despliegan debajo con la flecha. */
export interface Opcion { a: string; icono: string; texto: string; hijas?: Opcion[] }
export interface Seccion { titulo: string; opciones: Opcion[] }

const INICIO: Opcion = { a: '/', icono: 'pi-home', texto: 'Inicio' };
const CARTERAS: Opcion = { a: '/carteras', icono: 'pi-briefcase', texto: 'Carteras' };
const CLIENTES: Opcion = { a: '/clientes', icono: 'pi-users', texto: 'Clientes' };

/** Lo que ve cualquier persona. Los demás módulos se suman al descargarse, y solo se descargan para quien tiene permiso. */
export const COMUNES: Opcion[] = [INICIO, CARTERAS, CLIENTES];
/** `equipo` va en lugar de «Carteras»; `trabajo` se agrega debajo. */
export interface MenuExtra { equipo?: Opcion; trabajo?: Opcion[]; administracion?: Opcion[]; seguridad?: Opcion[] }

export function armarMenu(extras: MenuExtra[]): Seccion[] {
  const equipo = extras.find((extra) => extra.equipo)?.equipo;
  const administracion = extras.flatMap((extra) => extra.administracion ?? []);
  const seguridad = extras.flatMap((extra) => extra.seguridad ?? []);
  return [
    { titulo: 'Espacio de trabajo', opciones: [...COMUNES.map((opcion) => (opcion === CARTERAS && equipo ? equipo : opcion)), ...extras.flatMap((extra) => extra.trabajo ?? [])] },
    ...(administracion.length ? [{ titulo: 'Administración', opciones: administracion }] : []),
    ...(seguridad.length ? [{ titulo: 'Seguridad', opciones: seguridad }] : []),
  ];
}

/** Sin niveles, para el menú del celular. */
export const aplanar = (secciones: Seccion[]): Opcion[] => secciones.flatMap(({ opciones }) => opciones.flatMap((opcion) => [opcion, ...opcion.hijas ?? []]));

/** La ficha de un cliente es parte de «Clientes»; para el administrador, la lista de carteras es parte de «Equipo». */
export const estaEn = (ruta: string, a: string): boolean => ruta === a || (a !== '/' && ruta.startsWith(`${a}/`)) || (a === '/equipo' && ruta === '/carteras');

/** «Orozco Campos, Diego» → «OD» */
export function iniciales(nombre: string): string {
  return nombreCorto(nombre).split(/[\s,]+/).filter(Boolean).slice(0, 2).map((parte) => parte[0]!.toLocaleUpperCase('es')).join('');
}
