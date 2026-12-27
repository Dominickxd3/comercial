import { useEffect, useRef, useState } from 'react';

import { api } from '../../../compartido/api/api';
import { type Consumo, textoConsumo } from '../utilidades/consumo';
import { recordado, recordar } from '../utilidades/recordar';

const CADA_MS = 5 * 60_000;

/** Vigila el cupo de Google Maps y llama a `avisar` una vez por nivel y por día. Solo para el administrador. */
export function useConsumoMapas(cuenta: string, activo: boolean, avisar: (consumo: Consumo) => void) {
  const claveAviso = `gpc.consumo.aviso.${cuenta}`;
  const claveVista = `gpc.consumo.vista.${cuenta}`;
  const [consumo, setConsumo] = useState<Consumo | null>(null);
  const [vista, setVista] = useState(() => recordado(claveVista));
  const alAvisar = useRef(avisar);
  alAvisar.current = avisar;

  useEffect(() => {
    if (!activo) { setConsumo(null); return; }
    let vigente = true;
    const pedir = () => void api<Consumo>('/administracion/consumo-mapas/aviso', { automatica: true }).then((datos) => { if (vigente) setConsumo(datos); }).catch(() => undefined);
    pedir();
    const reloj = window.setInterval(pedir, CADA_MS);
    return () => { vigente = false; window.clearInterval(reloj); };
  }, [activo]);

  // Lo del mes se avisa una vez al mes; lo del día, una vez al día
  const tramo = consumo?.aviso ? `${consumo.aviso.nivel.endsWith('MES') ? consumo.dia.slice(0, 7) : consumo.dia}|${consumo.aviso.nivel}` : '';
  useEffect(() => {
    if (!tramo || !consumo || recordado(claveAviso) === tramo) return;
    recordar(claveAviso, tramo);
    alAvisar.current(consumo);
  }, [tramo, consumo, claveAviso]);

  const marcarVista = () => { setVista(tramo); recordar(claveVista, tramo); };
  return { mapas: consumo && textoConsumo(consumo), sinVer: tramo !== '' && vista !== tramo, marcarVista };
}
