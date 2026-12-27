import { useEffect, useRef, useState } from 'react';
import type { GeoJSONSource, Marker } from 'maplibre-gl';

import { useAvisos } from '../avisos/AvisosContext';
import { contorno } from './circulo';
import { crearBotones, MARGEN_UTIL_M, ZOOM_CERCA } from './controles';
import { DIBUJO_PIN } from './marcadores';
import type { MapaLibre } from './motor-libre';
import { obtenerPunto, type Punto } from './ubicacion';

export interface Marca { id: string; latitude: number; longitude: number; titulo: string; color: string;
  /** Margen del GPS en metros: se dibuja como un círculo. */
  margenM?: number | null;
  /** Marcador de cliente con su nombre debajo, en vez de un punto. */
  etiqueta?: { texto: string };
  /** El marcador rojo de un punto de entrega. */
  pin?: boolean;
}
interface Props {
  marcas: Marca[];
  /** El mapa se acerca a esta marca. */
  enfocada?: string | null;
  /** Cada vez que cambia, el mapa vuelve a sus marcas. */
  centrado?: number;
  alElegir?: (id: string) => void;
  /** Con él, el marcador se arrastra y tocar el mapa lo lleva ahí. */
  alMover?: (lugar: { latitude: number; longitude: number }) => void;
  /** Muestra dónde está la persona y el botón para volver ahí. */
  conUbicacion?: boolean;
  className?: string;
  /** Dónde se abre si no hay marcas. */
  inicio?: { latitude: number; longitude: number } | null;
}
type Motor = typeof import('./motor-libre');

/** Desde este acercamiento se leen los nombres; más lejos se taparían entre sí (se ven al pasar el puntero). */
const ZOOM_NOMBRES = 14;
const ZOOM_DIRECCION = 17;
const VACIO = { type: 'FeatureCollection' as const, features: [] };
const quieto = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const zonaDe = (lugar: { latitude: number; longitude: number }, radioM: number, color: string) =>
  ({ type: 'Feature' as const, properties: { color }, geometry: { type: 'Polygon' as const, coordinates: [contorno(lugar, radioM)] } });

function ponerCapas(mapa: MapaLibre, { FUENTE_NOMBRES }: Motor): void {
  for (const fuente of ['yo', 'zonas', 'marcas']) mapa.addSource(fuente, { type: 'geojson', data: VACIO });
  for (const fuente of ['yo', 'zonas']) {
    mapa.addLayer({ id: `${fuente}-fondo`, type: 'fill', source: fuente, paint: { 'fill-color': ['get', 'color'], 'fill-opacity': 0.12 } });
    mapa.addLayer({ id: `${fuente}-borde`, type: 'line', source: fuente, paint: { 'line-color': ['get', 'color'], 'line-opacity': 0.5 } });
  }
  mapa.addLayer({ id: 'puntos', type: 'circle', source: 'marcas', filter: ['==', ['get', 'clase'], 'punto'],
    paint: { 'circle-color': ['get', 'color'], 'circle-radius': 8, 'circle-stroke-color': '#fff', 'circle-stroke-width': 2 } });
  mapa.addLayer({ id: 'clientes', type: 'symbol', source: 'marcas', filter: ['==', ['get', 'clase'], 'cliente'],
    layout: { 'icon-image': ['get', 'color'], 'icon-anchor': 'bottom', 'icon-allow-overlap': true, 'icon-ignore-placement': true } });
  mapa.addLayer({ id: 'nombres', type: 'symbol', source: 'marcas', minzoom: ZOOM_NOMBRES, filter: ['==', ['get', 'clase'], 'cliente'],
    layout: { 'text-field': ['get', 'nombre'], 'text-font': FUENTE_NOMBRES, 'text-size': 12, 'text-anchor': 'top', 'text-offset': [0, 0.3], 'text-max-width': 14 },
    paint: { 'text-color': '#202020', 'text-halo-color': '#fff', 'text-halo-width': 2 } });
}

/** Mapa para mirar una o varias marcas. No usa Google: abrirlo no gasta. Se encuadra solo cuando cambian. */
export function MapaMarcas({ marcas, enfocada = null, centrado = 0, alElegir, alMover, conUbicacion = false, className = '', inicio = null }: Props) {
  const caja = useRef<HTMLDivElement>(null);
  const partes = useRef<{ mapa: MapaLibre; motor: Motor } | null>(null);
  const [listo, setListo] = useState(false);
  const [falla, setFalla] = useState(false);
  const elegir = useRef(alElegir);
  elegir.current = alElegir;
  const mover = useRef(alMover);
  mover.current = alMover;
  const editable = alMover !== undefined;
  // Si la persona movió el marcador, el mapa no debe saltar
  const propio = useRef('');
  const llevar = useRef(({ lng, lat }: { lng: number; lat: number }) => {
    const lugar = { latitude: Number(lat.toFixed(6)), longitude: Number(lng.toFixed(6)) };
    propio.current = `${lugar.latitude},${lugar.longitude}`;
    mover.current?.(lugar);
  });
  const { error } = useAvisos();
  const vacio = useRef(true);
  vacio.current = marcas.length === 0;
  const comienzo = useRef(inicio);

  useEffect(() => {
    let activo = true;
    let mapa: MapaLibre | null = null;
    import('./motor-libre').then((motor) => {
      if (!activo || !caja.current) return;
      const nuevo = mapa = motor.crearMapaLibre(caja.current);
      if (vacio.current && comienzo.current) nuevo.jumpTo({ center: [comienzo.current.longitude, comienzo.current.latitude], zoom: ZOOM_CERCA });
      let yo: Marker | null = null;
      const dibujar = (punto: Punto) => {
        if (!yo) {
          const azul = document.createElement('div');
          azul.className = 'mapa-yo';
          azul.title = 'Estás aquí';
          yo = new motor.maplibregl.Marker({ element: azul }).setLngLat([punto.longitude, punto.latitude]).addTo(nuevo);
        }
        yo.setLngLat([punto.longitude, punto.latitude]);
        nuevo.getSource<GeoJSONSource>('yo')?.setData({ type: 'FeatureCollection', features: [zonaDe(punto, punto.accuracy, '#4285f4')] });
      };
      const encuadrar = (punto: Punto) => {
        if (punto.accuracy > MARGEN_UTIL_M) { encuadre(motor, nuevo, contorno(punto, punto.accuracy)); return; }
        nuevo.easeTo({ center: [punto.longitude, punto.latitude], zoom: Math.max(nuevo.getZoom(), ZOOM_CERCA), animate: !quieto() });
      };
      const botones = crearBotones({ ubicar: conUbicacion, alFallar: (texto) => error(new Error(texto)), alVer: (punto) => { dibujar(punto); encuadrar(punto); },
        alAcercar: (paso) => nuevo.easeTo({ zoom: nuevo.getZoom() + paso, duration: 200, animate: !quieto() }) });
      // MapLibre solo deja tocar lo que lleva esta clase
      botones.classList.add('maplibregl-ctrl');
      nuevo.addControl({ onAdd: () => botones, onRemove: () => botones.remove() }, 'bottom-right');

      const nombre = new motor.maplibregl.Popup({ closeButton: false, closeOnClick: false, offset: 14, className: 'mapa-nombre' });
      for (const capa of ['clientes', 'puntos']) {
        nuevo.on('click', capa, ({ features }) => { const id = features?.[0]?.properties.id as string | undefined; if (id) elegir.current?.(id); });
        nuevo.on('mousemove', capa, ({ features, lngLat }) => {
          const titulo = features?.[0]?.properties.titulo as string | undefined;
          nuevo.getCanvas().style.cursor = elegir.current ? 'pointer' : '';
          if (titulo) nombre.setLngLat(lngLat).setText(titulo).addTo(nuevo);
        });
        nuevo.on('mouseleave', capa, () => { nuevo.getCanvas().style.cursor = ''; nombre.remove(); });
      }
      nuevo.on('click', ({ lngLat }) => {
        if (!mover.current) return;
        llevar.current(lngLat);
        // Marcado de lejos, el punto no es exacto: se acerca para poder afinarlo
        if (nuevo.getZoom() < ZOOM_CERCA) nuevo.easeTo({ center: lngLat, zoom: ZOOM_CERCA, animate: !quieto() });
      });
      nuevo.once('style.load', () => {
        if (!activo) return;
        ponerCapas(nuevo, motor);
        partes.current = { mapa: nuevo, motor };
        setListo(true);
        if (!conUbicacion) return;
        void obtenerPunto({ preguntar: false, esperaMs: 10_000, pronto: true, antiguedadMs: 60_000 }).then((punto) => {
          if (!activo || 'motivo' in punto) return;
          dibujar(punto);
          // Con clientes en el mapa, el encuadre es para ellos
          if (vacio.current) encuadrar(punto);
        });
      });
    }).catch(() => { if (activo) setFalla(true); });
    return () => { activo = false; partes.current = null; setListo(false); mapa?.remove(); };
  }, [conUbicacion, error]);

  // Mismo contenido, mismas marcas: refrescar los datos no debe mover el mapa
  const firma = JSON.stringify(marcas);
  useEffect(() => {
    if (!listo || !partes.current) return;
    const { mapa, motor } = partes.current;
    const lista = JSON.parse(firma) as Marca[];
    let vigente = true;
    const pines = lista.filter(({ pin }) => pin).map(({ latitude, longitude, titulo }) => {
      const gota = document.createElement('img');
      Object.assign(gota, { src: DIBUJO_PIN, width: 32, height: 50, alt: titulo, title: titulo });
      const pin = new motor.maplibregl.Marker({ element: gota, anchor: 'bottom', draggable: editable }).setLngLat([longitude, latitude]).addTo(mapa);
      pin.on('dragend', () => llevar.current(pin.getLngLat()));
      return pin;
    });
    mapa.getSource<GeoJSONSource>('zonas')?.setData({ type: 'FeatureCollection', features: lista.flatMap((uno) => uno.margenM ? [zonaDe(uno, uno.margenM, uno.color)] : []) });
    const poner = () => {
      if (vigente) mapa.getSource<GeoJSONSource>('marcas')?.setData({ type: 'FeatureCollection', features: lista.filter(({ pin }) => !pin).map(({ id, latitude, longitude, titulo, color, etiqueta }) => ({
        type: 'Feature', properties: { id, titulo, color, clase: etiqueta ? 'cliente' : 'punto', nombre: etiqueta?.texto ?? '' }, geometry: { type: 'Point', coordinates: [longitude, latitude] } })) });
    };
    Promise.all([...new Set(lista.filter(({ etiqueta }) => etiqueta).map(({ color }) => color))].map((color) => motor.ponerDibujo(mapa, color))).then(poner, poner);
    if (lista.length !== 1 || propio.current !== `${lista[0]!.latitude},${lista[0]!.longitude}`) encuadrarMarcas(motor, mapa, lista);
    return () => { vigente = false; pines.forEach((uno) => uno.remove()); };
  }, [listo, firma, editable]);

  useEffect(() => {
    const marca = listo && enfocada !== null ? (JSON.parse(firma) as Marca[]).find(({ id }) => id === enfocada) : undefined;
    if (!marca || !partes.current) return;
    const { mapa } = partes.current;
    mapa.flyTo({ center: [marca.longitude, marca.latitude], zoom: Math.max(mapa.getZoom(), ZOOM_DIRECCION), duration: 700, animate: !quieto() });
  }, [listo, enfocada, firma]);

  const actuales = useRef(marcas);
  actuales.current = marcas;
  useEffect(() => {
    if (centrado && partes.current) encuadrarMarcas(partes.current.motor, partes.current.mapa, actuales.current);
  }, [centrado]);

  return (
    <div className={`mapa-marcas ${className}`}>
      <div ref={caja} className="mapa-marcas__lienzo" role="application" aria-label="Mapa" />
      {falla && <p className="mapa-marcas__falla" role="alert">No se pudo abrir el mapa. Revisa la conexión a internet y recarga la página.</p>}
    </div>
  );
}

function encuadre({ maplibregl }: Motor, mapa: MapaLibre, puntos: [number, number][]): void {
  const limites = puntos.reduce((zona, punto) => zona.extend(punto), new maplibregl.LngLatBounds());
  mapa.fitBounds(limites, { padding: { top: 70, right: 60, bottom: 40, left: 60 }, maxZoom: ZOOM_DIRECCION, animate: false });
}

function encuadrarMarcas(motor: Motor, mapa: MapaLibre, lista: Marca[]): void {
  if (lista.length > 0) encuadre(motor, mapa, lista.flatMap((uno) => uno.margenM ? contorno(uno, uno.margenM) : [[uno.longitude, uno.latitude] as [number, number]]));
}
