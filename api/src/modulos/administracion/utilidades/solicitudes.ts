import type { CuentaDirectorio, Solicitud } from '../tipos/usuario';

type Fila = Pick<Solicitud, 'cuenta' | 'nombre' | 'fecha' | 'navegador'>;

/**
 * Completa cada solicitud con lo que el ERP sabe de la cuenta. Solo es `directa` (un toque) la de un trabajador vigente: a la de Google
 * hay que elegirle carteras, y su nombre lo escribió la propia persona. Si el usuario ya no está activo en el ERP, no se le puede dar acceso.
 */
export function solicitudesDe(filas: Fila[], directorio: CuentaDirectorio[]): Solicitud[] {
  const cuentas = new Map(directorio.map((cuenta) => [cuenta.cuenta.toLowerCase(), cuenta]));
  return filas.flatMap((fila): Solicitud[] => {
    if (fila.cuenta.includes('@')) return [{ ...fila, google: true, cargo: null, carteras: 0, trabajadorId: null, directa: false }];
    const erp = cuentas.get(fila.cuenta.toLowerCase());
    if (!erp) return [];
    const { nombre, cargo, carteras, trabajadorId } = erp;
    return [{ ...fila, nombre, google: false, cargo, carteras, trabajadorId, directa: trabajadorId !== null }];
  });
}
