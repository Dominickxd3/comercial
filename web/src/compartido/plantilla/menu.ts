export interface Opcion { a: string; icono: string; texto: string }
export interface Seccion { titulo: string; opciones: Opcion[] }

const CLIENTES: Opcion = { a: '/clientes', icono: 'pi-users', texto: 'Clientes' };
const MAPA: Opcion = { a: '/mapa', icono: 'pi-map', texto: 'Mapa' };

/** Lo que ve cualquier persona. Los módulos de otros roles se suman al descargarse, y solo se descargan para esos roles. */
export const COMUNES: Opcion[] = [{ a: '/', icono: 'pi-briefcase', texto: 'Carteras' }, CLIENTES, MAPA];
/** `inicio` reemplaza la primera opción; `trabajo` se agrega debajo. */
export interface MenuExtra { inicio?: Opcion; trabajo?: Opcion[]; administracion?: Opcion[] }

export function armarMenu(extras: MenuExtra[]): Seccion[] {
  const inicio = extras.find((extra) => extra.inicio)?.inicio;
  const administracion = extras.flatMap((extra) => extra.administracion ?? []);
  return [
    { titulo: 'Espacio de trabajo', opciones: [...(inicio ? [inicio, ...COMUNES.slice(1)] : COMUNES), ...extras.flatMap((extra) => extra.trabajo ?? [])] },
    ...(administracion.length ? [{ titulo: 'Administración', opciones: administracion }] : []),
  ];
}

/** La lista de carteras es parte del inicio; la ficha de un cliente, de «Clientes». */
export const estaEn = (ruta: string, a: string): boolean => (a === '/' ? /^\/($|carteras$)/.test(ruta) : ruta === a || ruta.startsWith(`${a}/`));

/** «Orozco Campos, Diego» → «OC» */
export function iniciales(nombre: string): string {
  return nombre.split(/[\s,]+/).filter(Boolean).slice(0, 2).map((parte) => parte[0]!.toLocaleUpperCase('es')).join('');
}
