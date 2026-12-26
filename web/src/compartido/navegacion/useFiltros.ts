import { useCallback, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

/**
 * Filtros de una lista, guardados en el historial del navegador y no en la dirección: al volver siguen iguales, y ni la barra de
 * direcciones ni el historial muestran nombres, documentos o cuentas.
 */
export function useFiltros<T extends object>(inicial: T): [T, (cambio: Partial<T>) => void] {
  const { pathname, state } = useLocation();
  const navegar = useNavigate();
  const filtros = { ...inicial, ...(state as { filtros?: Partial<T> } | null)?.filtros };
  const actual = useRef(filtros);
  actual.current = filtros;
  const cambiar = useCallback((cambio: Partial<T>) => {
    actual.current = { ...actual.current, ...cambio };
    navegar(pathname, { replace: true, state: { filtros: actual.current }, preventScrollReset: true });
  }, [navegar, pathname]);
  return [filtros, cambiar];
}
/** Lo que no está vacío, listo para la API. */
export const consulta = (valores: Record<string, string | number | null | undefined>): string =>
  new URLSearchParams(Object.entries(valores).filter(([, valor]) => valor !== '' && valor != null).map(([clave, valor]) => [clave, String(valor)])).toString();
