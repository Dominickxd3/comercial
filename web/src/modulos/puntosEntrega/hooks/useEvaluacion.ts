import { useEffect, useRef, useState } from 'react';

import type { Evaluacion } from '../../cartera/tipos/cliente';
import type { Coordenadas } from '../componentes/MapaPunto';
import { direccionDelPunto } from '../servicios/lugares.service';
import { type DatosPunto, evaluar } from '../servicios/puntos.service';
import { MISMO_LUGAR_M, metrosEntre } from '../utilidades/direccion-al-mover';
import type { DireccionCercana } from '../utilidades/direccion-cercana';
import type { Lugar } from '../utilidades/lugar-google';
import { lugarOficial } from '../utilidades/lugares-peru';

const ESPERA_MS = 300;

/**
 * Compara el marcador con la dirección. Al moverlo pregunta a Google qué calle hay ahí, salvo que siga junto al último
 * lugar consultado (cada consulta se paga), y el servidor decide si algo no cuadra.
 */
export function useEvaluacion(ruta: string, datos: DatosPunto, alUbicar: (marcador: DatosPunto['marcador'], lugar: Lugar | null) => void) {
  /** Marcador movido a mano que todavía no se consultó. */
  const [movido, setMovido] = useState<Coordenadas | null>(null);
  const [cercana, setCercana] = useState<DireccionCercana | null>(null);
  const [resultado, setResultado] = useState<Evaluacion | null>(null);
  /** El último lugar del que ya se sabe la calle. */
  const conocido = useRef<{ punto: Coordenadas; hallada: DireccionCercana | null } | null>(null);
  const avisar = useRef(alUbicar);
  avisar.current = alUbicar;
  const ultimos = useRef(datos);
  ultimos.current = datos;

  useEffect(() => {
    if (!movido) return;
    let vigente = true;
    const antes = conocido.current;
    const espera = window.setTimeout(() => {
      const consulta = antes && metrosEntre(antes.punto, movido) <= MISMO_LUGAR_M ? Promise.resolve(antes.hallada)
        : direccionDelPunto(movido).then((hallada) => { conocido.current = { punto: movido, hallada }; return hallada; });
      // Sin Google se compara solo la distancia
      consulta.catch(() => null).then((hallada) => {
        if (!vigente) return;
        const encontrada = hallada && { ...hallada, lugar: lugarOficial(hallada.lugar) };
        setCercana(encontrada);
        avisar.current(encontrada && { direccion: encontrada.direccion, distrito: encontrada.lugar.distrito }, encontrada?.lugar ?? null);
        setMovido(null);
      });
    }, ESPERA_MS);
    return () => { vigente = false; window.clearTimeout(espera); };
  }, [movido]);

  const { direccion, distrito, punto, google, marcador } = datos;
  useEffect(() => {
    if (movido) return;
    if (!punto || direccion.trim().length < 3) { setResultado(null); return; }
    const control = new AbortController();
    const espera = window.setTimeout(() => {
      // Si no responde, igual se evalúa al guardar
      evaluar(ruta, ultimos.current, control.signal).then(setResultado).catch(() => { if (!control.signal.aborted) setResultado(null); });
    }, 300);
    return () => { control.abort(); window.clearTimeout(espera); };
  }, [ruta, movido, direccion, distrito, punto, google, marcador]);

  return {
    resultado, cercana, comprobando: movido !== null,
    alMover: (lugar: Coordenadas) => { setCercana(null); setResultado(null); setMovido(lugar); },
    /** La dirección que se eligió en el buscador ya dice qué calle hay en ese punto. */
    recordar: (lugar: Coordenadas, hallada: DireccionCercana) => { conocido.current = { punto: lugar, hallada }; },
    olvidar: () => { setCercana(null); setMovido(null); },
  };
}
