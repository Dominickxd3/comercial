import { useEffect, useRef, useState } from 'react';

import { useAvisos } from '../avisos/AvisosContext';
import { ponerControles } from './controles';
import { FAILURE_TEXT, type GoogleMapsFailure, loadMapsLibraries, onGoogleMapsFailure } from './google-loader';
import { pedirMapa } from './mapa-compartido';
import { pinCliente } from './marcadores';
import { obtenerPunto } from './ubicacion';

export interface Marca { id: string; latitude: number; longitude: number; titulo: string; color: string;
  /** Margen del GPS en metros: se dibuja como un círculo. */
  margenM?: number | null;
  /** Marcador de cliente con su nombre encima, en vez de un punto. */
  etiqueta?: { texto: string; clase: string };
}
/** Desde este acercamiento se leen los nombres; más lejos se taparían entre sí (se ven al pasar el puntero). */
const ZOOM_NOMBRES = 15;
const MAX_NOMBRES = 40;
const ZOOM_DIRECCION = 18;
const LIMA = { lat: -12.0464, lng: -77.0428 };

/** Mapa para mirar varias marcas a la vez. Se encuadra solo cuando cambian. */
export function MapaMarcas({ marcas, enfocada = null, alElegir, conUbicacion = false, className = '' }: { marcas: Marca[]; /** El mapa se acerca a esta marca. */ enfocada?: string | null; alElegir?: (id: string) => void; /** Muestra dónde está la persona y el botón para volver ahí. */ conUbicacion?: boolean; className?: string }) {
  const caja = useRef<HTMLDivElement>(null);
  const partes = useRef<{ mapa: google.maps.Map; Marker: typeof google.maps.Marker; Circle: typeof google.maps.Circle } | null>(null);
  const [listo, setListo] = useState(false);
  const [falla, setFalla] = useState<GoogleMapsFailure | null>(null);
  const elegir = useRef(alElegir);
  elegir.current = alElegir;
  const { error } = useAvisos();
  const vacio = useRef(true);
  vacio.current = marcas.length === 0;

  useEffect(() => {
    let activo = true;
    let limpiar = () => {};
    const quitar = onGoogleMapsFailure(setFalla);
    loadMapsLibraries().then(({ maps, marker }) => {
      if (!activo || !caja.current) return;
      const { mapa, devolver } = pedirMapa(caja.current, { center: LIMA, zoom: 11 });
      const yo = ponerControles(mapa, { ubicar: conUbicacion, alFallar: (texto) => error(new Error(texto)) });
      limpiar = () => { yo.quitar(); devolver(); };
      if (conUbicacion) {
        void obtenerPunto({ preguntar: false, esperaMs: 10_000, pronto: true, antiguedadMs: 60_000 }).then((punto) => {
          if (!activo || 'motivo' in punto) return;
          yo.dibujar(punto);
          // Con clientes en el mapa, el encuadre es para ellos
          if (vacio.current) yo.encuadrar(punto);
        });
      }
      partes.current = { mapa, Marker: marker.Marker, Circle: maps.Circle };
      setListo(true);
    }).catch(() => undefined);
    return () => { activo = false; quitar(); limpiar(); partes.current = null; setListo(false); };
  }, [conUbicacion, error]);

  // Mismo contenido, mismas marcas: refrescar los datos no debe mover el mapa
  const firma = JSON.stringify(marcas);
  useEffect(() => {
    if (!listo || !partes.current) return;
    const { mapa, Marker, Circle } = partes.current;
    const lista = JSON.parse(firma) as Marca[];
    const limites = new google.maps.LatLngBounds();
    const nombrar = () => {
      const vista = mapa.getBounds();
      const cerca = (mapa.getZoom() ?? 0) >= ZOOM_NOMBRES && vista ? conNombre.filter(({ marcador }) => vista.contains(marcador.getPosition()!)) : [];
      const visibles = new Set(cerca.length <= MAX_NOMBRES ? cerca : []);
      for (const uno of conNombre) {
        const nombre = visibles.has(uno) ? uno.nombre : null;
        if ((uno.marcador.getLabel() ?? null) !== nombre) uno.marcador.setLabel(nombre);
      }
    };
    const conNombre: { marcador: google.maps.Marker; nombre: google.maps.MarkerLabel }[] = [];
    const dibujados = lista.flatMap(({ id, latitude, longitude, titulo, color, margenM, etiqueta }) => {
      const position = { lat: latitude, lng: longitude };
      limites.extend(position);
      const marcador = new Marker({ map: mapa, position, title: etiqueta ? undefined : titulo, optimized: !etiqueta, icon: etiqueta ? pinCliente(color) : { path: google.maps.SymbolPath.CIRCLE, scale: lista.length > 50 ? 6 : 9, fillColor: color, fillOpacity: 1, strokeColor: '#fff', strokeWeight: 2 } });
      if (elegir.current) marcador.addListener('click', () => elegir.current?.(id));
      if (etiqueta) {
        const nombre = { text: etiqueta.texto, className: `cliente-etiqueta ${etiqueta.clase}`, color: '#202020', fontSize: '12px', fontWeight: '600' };
        conNombre.push({ marcador, nombre });
        marcador.addListener('mouseover', () => { marcador.setLabel(nombre); marcador.setZIndex(1_000); });
        marcador.addListener('mouseout', () => { marcador.setZIndex(null); nombrar(); });
      }
      if (!margenM) return [marcador];
      const circulo = new Circle({ map: mapa, center: position, radius: margenM, fillColor: color, fillOpacity: 0.12, strokeColor: color, strokeOpacity: 0.5, strokeWeight: 1, clickable: false });
      const borde = circulo.getBounds();
      if (borde) limites.union(borde);
      return [marcador, circulo];
    });
    if (lista.length === 1 && !lista[0]!.margenM) { mapa.setCenter(limites.getCenter()); mapa.setZoom(17); } else if (lista.length > 0) mapa.fitBounds(limites, 48);
    const quieto = mapa.addListener('idle', nombrar);
    return () => { quieto.remove(); dibujados.forEach((uno) => uno.setMap(null)); };
  }, [listo, firma]);

  useEffect(() => {
    const marca = listo && enfocada !== null ? (JSON.parse(firma) as Marca[]).find(({ id }) => id === enfocada) : undefined;
    if (!marca || !partes.current) return;
    const { mapa } = partes.current;
    mapa.panTo({ lat: marca.latitude, lng: marca.longitude });
    if ((mapa.getZoom() ?? 0) < ZOOM_DIRECCION) mapa.setZoom(ZOOM_DIRECCION);
  }, [listo, enfocada, firma]);

  return (
    <div className={`mapa-marcas ${className}`}>
      <div ref={caja} className="mapa-marcas__lienzo" role="application" aria-label="Mapa" />
      {falla && <p className="mapa-marcas__falla" role="alert">{FAILURE_TEXT[falla]}</p>}
    </div>
  );
}
