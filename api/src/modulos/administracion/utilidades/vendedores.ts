import type { CuentaDirectorio, UsuarioPortal, Vendedor } from '../tipos/usuario';

/** El ERP también marca carteras a cobranzas, facturación o almacén: solo cuentan los cargos comerciales. */
export const esCargoComercial = (cargo: string | null): boolean => /\b(ventas|vendedora?|comercial)\b/i.test(cargo ?? '');

/**
 * Vendedores con sus carteras vigentes: quien tiene acceso como vendedor o supervisor y, entre los demás, los trabajadores
 * vigentes con cargo comercial y alguna cartera. `marcadas` son las carteras de cada cuenta en el ERP
 * y `registros`, los clientes que terminó cada persona del portal.
 */
export function vendedoresDe(
  usuarios: UsuarioPortal[], cuentas: CuentaDirectorio[], marcadas: Map<string, string[]>, registros: Map<number, number>): Vendedor[] {
  const conAcceso = usuarios
    .filter(({ erpActivo, trabajadorVigente }) => erpActivo !== false && trabajadorVigente !== false)
    .filter(({ activo, rol, cargo }) => (activo ? rol !== 'ADMIN' : esCargoComercial(cargo)))
    // Una cuenta de Google no está en el ERP: sus carteras se dan en el portal
    .map(({ id, cuenta, nombre, cargo, activo, erpActivo, carteras }) => ({
      cuenta, nombre, cargo, acceso: activo, carteras: erpActivo === null ? carteras : marcadas.get(cuenta) ?? [], registrados: registros.get(id) ?? 0,
    }));
  const sinAcceso = cuentas.filter(({ cargo }) => esCargoComercial(cargo))
    .map(({ cuenta, nombre, cargo }) => ({ cuenta, nombre, cargo, acceso: false, carteras: marcadas.get(cuenta) ?? [], registrados: 0 }));
  return [...conAcceso, ...sinAcceso].filter(({ acceso, carteras }) => acceso || carteras.length > 0)
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
}
