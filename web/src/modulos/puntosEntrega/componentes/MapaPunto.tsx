import { useEffect, useRef, useState } from 'react';

import { useAvisos } from '../../../compartido/avisos/AvisosContext';
import { MARGEN_UTIL_M, ponerControles } from '../../../compartido/mapas/controles';
import { FAILURE_TEXT, type GoogleMapsFailure, loadMapsLibraries, onGoogleMapsFailure } from '../../../compartido/mapas/google-loader';
import { pedirMapa } from '../../../compartido/mapas/mapa-compartido';
import { pinGoogle } from '../../../compartido/mapas/marcadores';
import { obtenerPunto } from '../../../compartido/mapas/ubicacion';

export interface Coordenadas { latitude: number; longitude: number }
const LIMA = { lat: -12.0464, lng: -77.0428 };
const ZOOM_PUNTO = 18;

interface Props {
  punto: Coordenadas | null; centro: Coordenadas | null;
  /** Nombre corto al lado del marcador. */
  etiqueta?: string;
  /** Cada vez que cambia, el mapa vuelve al marcador. */
  centrado?: number;
  /** Sin él, el mapa es solo para mirar. */
  alMover?: (punto: Coordenadas) => void;
}

/** Mapa con un marcador que se arrastra o se mueve tocando el mapa. */
export function MapaPunto({ punto, centro, etiqueta, centrado = 0, alMover }: Props) {
  const caja = useRef<HTMLDivElement>(null);
  const partes = useRef<{ mapa: google.maps.Map; marcador: google.maps.Marker } | null>(null);
  const [listo, setListo] = useState(false);
  const [falla, setFalla] = useState<GoogleMapsFailure | null>(null);
  const mover = useRef(alMover);
  mover.current = alMover;
  const { error } = useAvisos();
  const fijo = !alMover;
  const inicial = useRef(punto ?? centro);
  // Si la persona movió el marcador, el mapa no debe saltar
  const propio = useRef<Coordenadas | null>(null);

  useEffect(() => {
    let activo = true;
    let limpiar = () => {};
    const quitar = onGoogleMapsFailure(setFalla);
    loadMapsLibraries().then(({ marker }) => {
      if (!activo || !caja.current) return;
      const inicio = inicial.current;
      const { mapa, devolver } = pedirMapa(caja.current, {
        center: inicio ? { lat: inicio.latitude, lng: inicio.longitude } : LIMA, zoom: inicio ? ZOOM_PUNTO : 11,
        mapTypeControl: true, mapTypeControlOptions: { mapTypeIds: ['roadmap', 'hybrid'] },
      });
      const miUbicacion = ponerControles(mapa, { ubicar: !fijo, alFallar: (texto) => error(new Error(texto)) });
      const marcador = new marker.Marker({ map: mapa, icon: pinGoogle(), zIndex: 2, draggable: !fijo, visible: false, title: fijo ? 'Punto de entrega' : 'Punto de entrega: arrástralo al lugar exacto' });
      const avisar = (lugar: google.maps.LatLng | null | undefined) => {
        if (!lugar) return;
        const nuevo = { latitude: Number(lugar.lat().toFixed(6)), longitude: Number(lugar.lng().toFixed(6)) };
        propio.current = nuevo;
        mover.current?.(nuevo);
      };
      let toque: google.maps.MapsEventListener | null = null;
      limpiar = () => { toque?.remove(); marcador.setMap(null); miUbicacion.quitar(); devolver(); };
      if (!fijo) {
        marcador.addListener('dragend', () => avisar(marcador.getPosition()));
        toque = mapa.addListener('click', (event: google.maps.MapMouseEvent) => avisar(event.latLng));
        // Dónde está quien registra. No vuelve a pedir permiso ni sigue a la persona: se lee una vez
        void obtenerPunto({ preguntar: false, esperaMs: 8_000 }).then((yo) => {
          // Un lugar impreciso engañaría a quien marca el punto
          if (activo && !('motivo' in yo) && yo.accuracy <= MARGEN_UTIL_M) miUbicacion.dibujar(yo);
        });
      }
      partes.current = { mapa, marcador };
      setListo(true);
    }).catch(() => undefined);
    return () => { activo = false; quitar(); limpiar(); partes.current = null; setListo(false); };
  }, [fijo, error]);

  useEffect(() => {
    if (!listo || !partes.current) return;
    const { mapa, marcador } = partes.current;
    marcador.setVisible(punto !== null);
    if (!punto) return;
    const lugar = { lat: punto.latitude, lng: punto.longitude };
    marcador.setPosition(lugar);
    if (punto === propio.current) return;
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) marcador.setAnimation(google.maps.Animation.DROP);
    mapa.setCenter(lugar);
    if ((mapa.getZoom() ?? 0) < ZOOM_PUNTO) mapa.setZoom(ZOOM_PUNTO);
  }, [listo, punto]);

  useEffect(() => {
    if (listo) partes.current?.marcador.setLabel(etiqueta ? { text: etiqueta.length > 32 ? `${etiqueta.slice(0, 31)}…` : etiqueta, className: 'mapa-punto__etiqueta', color: '#b31412', fontSize: '14px', fontWeight: '600' } : null);
  }, [listo, etiqueta]);

  const lugar = useRef(punto);
  lugar.current = punto;
  useEffect(() => {
    if (!centrado || !partes.current || !lugar.current) return;
    partes.current.mapa.panTo({ lat: lugar.current.latitude, lng: lugar.current.longitude });
    partes.current.mapa.setZoom(ZOOM_PUNTO + 1);
  }, [centrado]);

  return (
    <div className="mapa-punto">
      <div ref={caja} className="mapa-punto__lienzo" role="application" aria-label={fijo ? 'Mapa con el punto de entrega' : 'Mapa: toca o arrastra el marcador al punto exacto'} />
      {falla && <p className="mapa-punto__falla" role="alert">{FAILURE_TEXT[falla]}</p>}
    </div>
  );
}
