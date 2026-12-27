import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import obrero from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';

import estilo from './estilo-libre.json';
import { dibujoCliente } from './marcadores';

/**
 * El mapa para mirar: OpenFreeMap con datos de OpenStreetMap. No pide clave ni cobra, se abra las veces que se abra.
 * Google solo se carga al buscar o cambiar una ubicación (MapaPunto).
 */
maplibregl.setWorkerUrl(obrero);

export { maplibregl };
export type MapaLibre = maplibregl.Map;
export const FUENTE_NOMBRES = ['Noto Sans Bold'];

export function crearMapaLibre(lugar: HTMLElement): MapaLibre {
  const mapa = new maplibregl.Map({
    container: lugar, style: estilo as unknown as maplibregl.StyleSpecification, center: [-77.0428, -12.0464], zoom: 10.5, maxZoom: 20,
    attributionControl: false, dragRotate: false, pitchWithRotate: false, touchPitch: false,
  });
  mapa.touchZoomRotate.disableRotation();
  // Los créditos son obligatorios: quedan pequeños, lejos de los botones
  mapa.addControl(new maplibregl.AttributionControl({ compact: false }), 'bottom-left');
  return mapa;
}

/** Deja listo en el mapa el marcador de un color. Al doble de tamaño, para que se vea nítido en el celular. */
export async function ponerDibujo(mapa: MapaLibre, color: string): Promise<void> {
  if (mapa.hasImage(color)) return;
  const imagen = new Image(68, 84);
  imagen.src = dibujoCliente(color);
  await imagen.decode();
  if (!mapa.hasImage(color)) mapa.addImage(color, imagen, { pixelRatio: 2 });
}
