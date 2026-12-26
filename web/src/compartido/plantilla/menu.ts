import { nombreCorto } from '../formato/nombre';

export interface Opcion { a: string; icono: string; texto: string }
export interface Seccion { titulo: string; opciones: Opcion[] }

const INICIO: Opcion = { a: '/', icono: 'pi-home', texto: 'Inicio' };
const CARTERAS: Opcion = { a: '/carteras', icono: 'pi-briefcase', texto: 'Carteras' };
const CLIENTES: Opcion = { a: '/clientes', icono: 'pi-users', texto: 'Clientes' };
const MAPA: Opcion = { a: '/mapa', icono: 'pi-map', texto: 'Mapa' };

/** Lo que ve cualquier persona. Los módulos de otros roles se suman al descargarse, y solo se descargan para esos roles. */
export const COMUNES: Opcion[] = [INICIO, CARTERAS, CLIENTES, MAPA];
/** `equipo` va en lugar de «Carteras»; `trabajo` se agrega debajo. */
export interface MenuExtra { equipo?: Opcion; trabajo?: Opcion[]; administracion?: Opcion[] }

export function armarMenu(extras: MenuExtra[]): Seccion[] {
  const equipo = extras.find((extra) => extra.equipo)?.equipo;
  const administracion = extras.flatMap((extra) => extra.administracion ?? []);
  return [
    { titulo: 'Espacio de trabajo', opciones: [...COMUNES.map((opcion) => (opcion === CARTERAS && equipo ? equipo : opcion)), ...extras.flatMap((extra) => extra.trabajo ?? [])] },
    ...(administracion.length ? [{ titulo: 'Administración', opciones: administracion }] : []),
  ];
}

/** La ficha de un cliente es parte de «Clientes»; para el administrador, la lista de carteras es parte de «Equipo». */
export const estaEn = (ruta: string, a: string): boolean => ruta === a || (a !== '/' && ruta.startsWith(`${a}/`)) || (a === '/equipo' && ruta === '/carteras');

/** «Orozco Campos, Diego» → «OD» */
export function iniciales(nombre: string): string {
  return nombreCorto(nombre).split(/[\s,]+/).filter(Boolean).slice(0, 2).map((parte) => parte[0]!.toLocaleUpperCase('es')).join('');
}
