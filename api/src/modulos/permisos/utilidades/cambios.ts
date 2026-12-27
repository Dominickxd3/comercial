import type { Permiso, Rol } from '../../../comun/tipos/persona';
import { aplicables, delRol, NOMBRE } from '../../acceso/utilidades/permisos';

/** Lo que se guarda: 1 o 0 donde difiere de su rol, null donde es igual. */
export const excepcionesDe = (rol: Rol, elegidos: readonly Permiso[]): [Permiso, boolean | null][] =>
  aplicables(rol).map((uno) => [uno, elegidos.includes(uno) === delRol(rol).includes(uno) ? null : elegidos.includes(uno)]);

/** «Se dio: Reportes. Se quitó: Exportar a Excel». null = no cambió nada. */
export function describirCambio(rol: Rol, antes: readonly Permiso[], elegidos: readonly Permiso[]): string | null {
  const lista = (unos: Permiso[]) => unos.map((uno) => NOMBRE[uno]).join(', ');
  const dados = aplicables(rol).filter((uno) => elegidos.includes(uno) && !antes.includes(uno));
  const quitados = aplicables(rol).filter((uno) => !elegidos.includes(uno) && antes.includes(uno));
  return [dados.length ? `Se dio: ${lista(dados)}` : null, quitados.length ? `Se quitó: ${lista(quitados)}` : null].filter(Boolean).join('. ') || null;
}
