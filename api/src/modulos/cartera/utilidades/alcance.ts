import type { Rol } from '../../../comun/tipos/persona';
import { SIN_CARTERA } from '../tipos/cartera';

/**
 * Condición SQL con los clientes que puede ver una persona (@yo = su id). El vendedor y el supervisor,
 * los de sus carteras; distribución y administración, todos.
 */
export function alcance(rol: Rol, alias: string): string {
  if (rol === 'ADMIN' || rol === 'DISTRIBUCION') return '1 = 1';
  return `EXISTS (SELECT 1 FROM dbo.UsuarioCarteras uc
    WHERE uc.id_usuario = @yo AND uc.hasta_utc IS NULL AND uc.cod_cartera = ${alias}.cod_vendedor)`;
}

/** Acota a una cartera (@cartera), siempre además del alcance: pedir una ajena no devuelve nada. */
export function enCartera(cartera: string | null, alias: string): string {
  if (cartera === null) return '1 = 1';
  return cartera === SIN_CARTERA ? `${alias}.cod_vendedor IS NULL` : `${alias}.cod_vendedor = @cartera`;
}

/** Las que le marcó el ERP, o las que se le dieron en el portal. */
export const deVendedor = (alias: string): string => `(EXISTS (SELECT 1 FROM dbo.UsuariosERPCarteras w WHERE w.cuenta = @vendedor AND w.cod_cartera = ${alias}.cod_vendedor)
  OR EXISTS (SELECT 1 FROM dbo.UsuarioCarteras w INNER JOIN dbo.Usuarios u ON u.id_usuario = w.id_usuario
    WHERE u.cuenta = @vendedor AND w.hasta_utc IS NULL AND w.cod_cartera = ${alias}.cod_vendedor))`;

/** Quién registra puntos, fotos y contactos. Distribución solo revisa. */
export const puedeEditar = (rol: Rol): boolean => rol !== 'DISTRIBUCION';
/** Quién revisa un punto confirmado. El vendedor no aprueba lo suyo. */
export const puedeRevisar = (rol: Rol): boolean => rol !== 'VENDEDOR';
