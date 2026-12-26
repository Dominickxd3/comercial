import { useEffect, useRef, useState } from 'react';

import { FAILURE_TEXT, type GoogleMapsFailure, loadMapsLibraries, onGoogleMapsFailure } from './google-loader';

export interface Marca { id: string; latitude: number; longitude: number; titulo: string; color: string;
  /** Margen del GPS en metros: se dibuja como un círculo. */
  margenM?: number | null;
}
const LIMA = { lat: -12.0464, lng: -77.0428 };

/** Mapa para mirar varias marcas a la vez. Se encuadra solo cuando cambian. */
export function MapaMarcas({ marcas, alElegir, className = '' }: { marcas: Marca[]; alElegir?: (id: string) => void; className?: string }) {
  const caja = useRef<HTMLDivElement>(null);
  const partes = useRef<{ mapa: google.maps.Map; Marker: typeof google.maps.Marker; Circle: typeof google.maps.Circle } | null>(null);
  const [listo, setListo] = useState(false);
  const [falla, setFalla] = useState<GoogleMapsFailure | null>(null);
  const elegir = useRef(alElegir);
  elegir.current = alElegir;

  useEffect(() => {
    let activo = true;
    const quitar = onGoogleMapsFailure(setFalla);
    loadMapsLibraries().then(({ maps, marker }) => {
      if (!activo || !caja.current) return;
      const mapa = new maps.Map(caja.current, { center: LIMA, zoom: 11, gestureHandling: 'greedy', streetViewControl: false, fullscreenControl: true, clickableIcons: false, mapTypeControl: false });
      partes.current = { mapa, Marker: marker.Marker, Circle: maps.Circle };
      setListo(true);
    }).catch(() => undefined);
    return () => { activo = false; quitar(); };
  }, []);

  // Mismo contenido, mismas marcas: refrescar los datos no debe mover el mapa
  const firma = JSON.stringify(marcas);
  useEffect(() => {
    if (!listo || !partes.current) return;
    const { mapa, Marker, Circle } = partes.current;
    const lista = JSON.parse(firma) as Marca[];
    const limites = new google.maps.LatLngBounds();
    const dibujados = lista.flatMap(({ id, latitude, longitude, titulo, color, margenM }) => {
      const position = { lat: latitude, lng: longitude };
      limites.extend(position);
      const marcador = new Marker({ map: mapa, position, title: titulo, icon: { path: google.maps.SymbolPath.CIRCLE, scale: lista.length > 50 ? 6 : 9, fillColor: color, fillOpacity: 1, strokeColor: '#fff', strokeWeight: 2 } });
      if (elegir.current) marcador.addListener('click', () => elegir.current?.(id));
      if (!margenM) return [marcador];
      const circulo = new Circle({ map: mapa, center: position, radius: margenM, fillColor: color, fillOpacity: 0.12, strokeColor: color, strokeOpacity: 0.5, strokeWeight: 1, clickable: false });
      const borde = circulo.getBounds();
      if (borde) limites.union(borde);
      return [marcador, circulo];
    });
    if (lista.length === 1 && !lista[0]!.margenM) { mapa.setCenter(limites.getCenter()); mapa.setZoom(17); } else if (lista.length > 0) mapa.fitBounds(limites, 48);
    return () => dibujados.forEach((uno) => uno.setMap(null));
  }, [listo, firma]);

  return (
    <div className={`mapa-marcas ${className}`}>
      <div ref={caja} className="mapa-marcas__lienzo" role="application" aria-label="Mapa" />
      {falla && <p className="mapa-marcas__falla" role="alert">{FAILURE_TEXT[falla]}</p>}
    </div>
  );
}
