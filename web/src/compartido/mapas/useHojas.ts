import { useCallback, useEffect, useRef, useState } from 'react';

import { direccionMapa, type Vista } from './google-libre';

export interface Hoja { id: number; vista: Vista; lista: boolean }
/** Google avisa que cargó un poco antes de pintar las calles. */
const PINTAR_MS = 350;
let siguiente = 1;

/**
 * Los mapas insertados que hacen falta para una vista. El anterior se queda hasta que el nuevo está pintado: no parpadea.
 * `esperaMs` junta varios movimientos seguidos en un solo pedido.
 */
export function useHojas(vista: Vista, esperaMs: number): [Hoja[], (id: number) => void] {
  const [hojas, setHojas] = useState<Hoja[]>(() => [{ id: siguiente++, vista, lista: false }]);
  const direccion = direccionMapa(vista);
  const pedida = useRef(direccion);
  useEffect(() => {
    if (pedida.current === direccion) return;
    const espera = window.setTimeout(() => {
      pedida.current = direccion;
      setHojas((antes) => [...antes.filter(({ lista }) => lista).slice(-1), { id: siguiente++, vista, lista: false }]);
    }, esperaMs);
    return () => window.clearTimeout(espera);
  }, [direccion, vista, esperaMs]);
  const cargada = useCallback((id: number) => {
    window.setTimeout(() => setHojas((antes) => antes.some((una) => una.id === id) ? antes.filter((una) => una.id >= id).map((una) => una.id === id ? { ...una, lista: true } : una) : antes), PINTAR_MS);
  }, []);
  return [hojas, cargada];
}
