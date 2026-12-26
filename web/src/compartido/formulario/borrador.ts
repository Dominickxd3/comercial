/**
 * Lo escrito y todavía sin guardar. Vive solo en esta pestaña y separado por cuenta: sobrevive a una recarga, pero no queda en
 * el equipo al cerrarla.
 */
const PREFIJO = 'gpc.borrador.';

export function leerBorrador<T>(clave: string): T | null {
  try { return JSON.parse(sessionStorage.getItem(PREFIJO + clave) ?? 'null') as T | null; } catch { return null; }
}
/** null = ya se guardó o se descartó. */
export function fijarBorrador(clave: string, valor: unknown): void {
  try { if (valor === null) sessionStorage.removeItem(PREFIJO + clave); else sessionStorage.setItem(PREFIJO + clave, JSON.stringify(valor)); } catch { /* sin espacio: queda lo que está en pantalla */ }
}
export function olvidarBorradores(): void {
  try { Object.keys(sessionStorage).filter((clave) => clave.startsWith(PREFIJO)).forEach((clave) => sessionStorage.removeItem(clave)); } catch { /* nada que borrar */ }
}
