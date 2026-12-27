import { useEffect, useRef, useState } from 'react';

import { api, REFRESCAR } from '../../../compartido/api/api';
import { nivelEspera } from '../../../compartido/formato/espera';
import { recordado, recordar } from '../utilidades/recordar';

export interface Espera { clientes: number; desde: string | null }
const MINUTO = 60_000;
const CADA = 5;

/** Los clientes que esperan aprobación. Llama a `avisar` una vez por tramo (1 h, 4 h y cada día), aunque se recargue la página. */
export function useEspera(cuenta: string, activo: boolean, avisar: (espera: Espera) => void) {
  const claveAviso = `gpc.espera.aviso.${cuenta}`;
  const claveVista = `gpc.espera.vista.${cuenta}`;
  const [espera, setEspera] = useState<Espera | null>(null);
  const [ahora, setAhora] = useState(Date.now);
  const [vista, setVista] = useState(() => recordado(claveVista));
  const avisado = useRef(recordado(claveAviso));
  const alAvisar = useRef(avisar);
  alAvisar.current = avisar;

  useEffect(() => {
    if (!activo) { setEspera(null); return; }
    let vigente = true;
    let vueltas = 0;
    const pedir = () => void api<Espera>('/novedades/espera', { automatica: true }).then((datos) => { if (vigente) { setEspera(datos); setAhora(Date.now()); } }).catch(() => undefined);
    pedir();
    const reloj = window.setInterval(() => { setAhora(Date.now()); if (++vueltas % CADA === 0) pedir(); }, MINUTO);
    window.addEventListener(REFRESCAR, pedir);
    return () => { vigente = false; window.clearInterval(reloj); window.removeEventListener(REFRESCAR, pedir); };
  }, [activo]);

  const nivel = espera?.desde ? nivelEspera(espera.desde, ahora) : 0;
  const tramo = nivel > 0 ? `${espera!.desde}|${nivel}` : '';
  useEffect(() => {
    if (!tramo || !espera || avisado.current === tramo) return;
    avisado.current = tramo;
    recordar(claveAviso, tramo);
    alAvisar.current(espera);
  }, [tramo, espera, claveAviso]);

  const marcarVista = () => { setVista(tramo); recordar(claveVista, tramo); };
  return { espera: espera?.clientes ? espera : null, ahora, tarde: nivel > 0, sinVer: tramo !== '' && vista !== tramo, marcarVista };
}
