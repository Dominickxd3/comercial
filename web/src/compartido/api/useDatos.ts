import { useCallback, useEffect, useState } from 'react';

import { recuperar, respaldar } from '../sinConexion/respaldo';
import { api, ErrorApi, mensajeDe, REFRESCAR } from './api';

const ESPERA_MS = 400;

/** Lee una ruta de la API y la vuelve a leer con `recargar`, al volver a la página o cuando el servidor avisa de un cambio. Sin conexión usa lo último visto. */
export function useDatos<T>(ruta: string | null) {
  const [estado, setEstado] = useState<{ ruta: string | null; datos: T | null; error: string | null }>({ ruta: null, datos: null, error: null });
  const [vuelta, setVuelta] = useState({ numero: 0, sola: false });
  const pedir = useCallback((sola: boolean) => setVuelta(({ numero }) => ({ numero: numero + 1, sola })), []);
  const recargar = useCallback(() => pedir(false), [pedir]);

  useEffect(() => {
    if (!ruta) return;
    const control = new AbortController();
    api<T>(ruta, { senal: control.signal, automatica: vuelta.sola })
      .then((datos) => { setEstado({ ruta, datos, error: null }); void respaldar(ruta, datos); })
      .catch(async (error: unknown) => {
        const guardado = !control.signal.aborted && error instanceof ErrorApi && error.estado === 0 ? await recuperar<T>(ruta) : null;
        if (control.signal.aborted) return;
        if (guardado) setEstado((antes) => ({ ruta, datos: antes.ruta === ruta && antes.datos ? antes.datos : guardado, error: null }));
        else setEstado((antes) => ({ ruta, datos: antes.ruta === ruta ? antes.datos : null, error: mensajeDe(error) }));
      });
    return () => control.abort();
  }, [ruta, vuelta]);

  useEffect(() => {
    const alVolver = () => { if (document.visibilityState === 'visible') recargar(); };
    document.addEventListener('visibilitychange', alVolver);
    return () => document.removeEventListener('visibilitychange', alVolver);
  }, [recargar]);

  useEffect(() => {
    if (!ruta) return;
    let espera = 0;
    const alAvisar = (event: Event) => {
      // Un ingreso no cambia los clientes: solo refresca la administración
      if ((event as CustomEvent<string>).detail === 'accesos' && !ruta.startsWith('/administracion')) return;
      if (document.visibilityState !== 'visible') return;
      window.clearTimeout(espera);
      espera = window.setTimeout(() => pedir(true), ESPERA_MS);
    };
    window.addEventListener(REFRESCAR, alAvisar);
    return () => { window.clearTimeout(espera); window.removeEventListener(REFRESCAR, alAvisar); };
  }, [ruta, pedir]);

  const actual = estado.ruta === ruta;
  return { datos: actual ? estado.datos : null, error: actual ? estado.error : null, cargando: ruta !== null && !actual, recargar };
}
