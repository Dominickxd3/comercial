import { useEffect, useRef, useState } from 'react';

import type { Evaluacion } from '../../cartera/tipos/cliente';
import type { Coordenadas } from '../componentes/MapaPunto';
import { direccionDelPunto, prepararCalles } from '../servicios/calles.service';
import { type DatosPunto, evaluar } from '../servicios/puntos.service';
import { MISMO_LUGAR_M, metrosEntre } from '../utilidades/direccion-al-mover';
import type { DireccionCercana } from '../utilidades/direccion-cercana';
import type { Lugar } from '../utilidades/lugar-google';

const ESPERA_MS = 300;
interface Conocido { punto: Coordenadas; hallada: DireccionCercana }

/**
 * Compara el marcador con la dirección. Al moverlo busca en el mapa libre qué calle hay ahí, sin costo, salvo que
 * siga junto a un lugar cuya dirección ya se sabe, y el servidor decide si algo no cuadra.
 */
export function useEvaluacion(ruta: string, datos: DatosPunto, alUbicar: (marcador: DatosPunto['marcador'], lugar: Lugar | null, cruza: boolean) => void) {
  /** Marcador movido a mano que todavía no se consultó. */
  const [movido, setMovido] = useState<Coordenadas | null>(null);
  const [cercana, setCercana] = useState<DireccionCercana | null>(null);
  const [resultado, setResultado] = useState<Evaluacion | null>(null);
  /** No se encontró qué calle hay donde quedó el marcador. */
  const [sinCalle, setSinCalle] = useState(false);
  /** El lugar guardado o buscado, que tiene su dirección exacta, y el último que se consultó. */
  const [conocido, ultimo] = [useRef<Conocido | null>(datos.punto && datos.direccion ? { punto: datos.punto, hallada: { direccion: datos.direccion, lugar: { departamento: datos.departamento, provincia: datos.provincia, distrito: datos.distrito } } } : null), useRef<Conocido | null>(null)];
  const avisar = useRef(alUbicar);
  avisar.current = alUbicar;
  const ultimos = useRef(datos);
  ultimos.current = datos;

  useEffect(prepararCalles, []);
  useEffect(() => {
    if (!movido) return;
    let vigente = true;
    const sabido = [conocido.current, ultimo.current].find((uno) => uno && metrosEntre(uno.punto, movido) <= MISMO_LUGAR_M);
    const partida = [ultimo.current, conocido.current].find((uno) => uno?.hallada.lugar.distrito);
    const espera = window.setTimeout(() => {
      const consulta = sabido ? Promise.resolve(sabido.hallada)
        : direccionDelPunto(movido, partida ? { ...partida.hallada.lugar, punto: partida.punto } : null).then((hallada) => { if (vigente && hallada) ultimo.current = { punto: movido, hallada }; return hallada; });
      // Sin la calle se compara solo la distancia
      consulta.catch(() => null).then((hallada) => {
        if (!vigente) return;
        setCercana(hallada);
        setSinCalle(hallada === null);
        avisar.current(hallada && { direccion: hallada.direccion, distrito: hallada.lugar.distrito }, hallada?.lugar ?? null, hallada?.cruza ?? false);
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
    resultado, cercana, sinCalle, comprobando: movido !== null,
    alMover: (lugar: Coordenadas) => { setCercana(null); setSinCalle(false); setResultado(null); setMovido(lugar); },
    /** La dirección que se eligió en el buscador ya dice qué calle hay en ese punto. */
    recordar: (lugar: Coordenadas, hallada: DireccionCercana) => { conocido.current = { punto: lugar, hallada }; ultimo.current = null; },
    olvidar: () => { setCercana(null); setSinCalle(false); setMovido(null); },
  };
}
