/** Se distinguen sobre blanco y también con daltonismo, en este orden. */
const COLORES = ['#0d9488', '#e8590c', '#7c3aed', '#d97706', '#be185d', '#4d9a0a'];
export const CON_COLOR = COLORES.length;
export const SIN_COLOR = '#8a8a8a';

/**
 * Un color para cada una de las personas con más clientes; las demás van en gris. `antes` son los colores ya vistos:
 * al filtrar, quien sigue en pantalla conserva el suyo.
 */
export function coloresDe(claves: string[], antes: ReadonlyMap<string, string> = new Map()): Map<string, string> {
  const primeras = claves.slice(0, CON_COLOR);
  const dados = new Map<string, string>();
  const usados = new Set<string>();
  primeras.forEach((clave) => { const suyo = antes.get(clave); if (suyo && !usados.has(suyo)) { dados.set(clave, suyo); usados.add(suyo); } });
  const libres = COLORES.filter((color) => !usados.has(color));
  primeras.forEach((clave) => { if (!dados.has(clave)) dados.set(clave, libres.shift()!); });
  return dados;
}
