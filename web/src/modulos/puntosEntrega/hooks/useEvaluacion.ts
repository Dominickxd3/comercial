import { useEffect, useRef, useState } from 'react';

import type { Evaluacion } from '../../cartera/tipos/cliente';
import type { Coordenadas } from '../componentes/MapaPunto';
import { direccionDelPunto } from '../servicios/lugares.service';
import { type DatosPunto, evaluar } from '../servicios/puntos.service';
import type { DireccionCercana } from '../utilidades/direccion-cercana';
import type { Lugar } from '../utilidades/lugar-google';
import { lugarOficial } from '../utilidades/lugares-peru';

const ESPERA_MS = 700;

/**
 * Compara el marcador con la dirección. Al moverlo pregunta a Google qué calle hay ahí (una consulta cada vez
 * que se suelta) y el servidor decide si algo no cuadra.
 */
export function useEvaluacion(ruta: string, datos: DatosPunto, alUbicar: (marcador: DatosPunto['marcador'], lugar: Lugar | null) => void) {
  /** Marcador movido a mano que todavía no se consultó. */
  const [movido, setMovido] = useState<Coordenadas | null>(null);
  const [cercana, setCercana] = useState<DireccionCercana | null>(null);
  const [resultado, setResultado] = useState<Evaluacion | null>(null);
  const avisar = useRef(alUbicar);
  avisar.current = alUbicar;
  const ultimos = useRef(datos);
  ultimos.current = datos;

  useEffect(() => {
    if (!movido) return;
    let vigente = true;
    const espera = window.setTimeout(() => {
      // Sin Google se compara solo la distancia
      direccionDelPunto(movido).catch(() => null).then((hallada) => {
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
    olvidar: () => { setCercana(null); setMovido(null); },
  };
}
