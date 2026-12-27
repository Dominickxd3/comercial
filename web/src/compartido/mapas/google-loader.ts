import { importLibrary, setOptions } from '@googlemaps/js-api-loader';

import { api } from '../api/api';

/**
 * Carga única de Google Maps JavaScript API. La clave nunca se escribe en la consola.
 * - La que el administrador puso en «Consumo de mapas» (la entrega la API con la sesión).
 * - Si no puso ninguna: /config-mapa.js del servidor (window.__GP_MAPA__), fuera del repositorio.
 * - Desarrollo: VITE_GOOGLE_MAPS_API_KEY en web/.env.development.local (el build no la lee).
 * Solo se carga «places», y solo al buscar una dirección: los mapas no usan la clave (MapaGoogle).
 */
declare global {
  interface Window { __GP_MAPA__?: { googleMapsKey?: string } }
}
let pedida: Promise<string> | null = null;

/** Se pide una vez por visita. Si la API no responde, se usa la del servidor y se vuelve a preguntar la próxima vez. */
export function claveDelMapa(): Promise<string> {
  const deReserva = (window.__GP_MAPA__?.googleMapsKey || import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();
  return pedida ??= api<{ clave: string | null }>('/consumo-mapas/clave', { automatica: true }).then(({ clave }) => clave || deReserva, () => { pedida = null; return deReserva; });
}

let configured = false;
function configure(apiKey: string): void {
  if (configured) return;
  configured = true;
  setOptions({ key: apiKey, v: 'weekly', language: 'es', region: 'PE' });
}

/** Places solo se descarga cuando alguien busca un lugar. */
export async function loadPlacesLibrary(): Promise<google.maps.PlacesLibrary> {
  configure(await claveDelMapa());
  return importLibrary('places');
}
