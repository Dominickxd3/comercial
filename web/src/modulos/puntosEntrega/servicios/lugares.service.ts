import { contando } from '../../../compartido/mapas/consumo';
import { loadPlacesLibrary } from '../../../compartido/mapas/google-loader';

import { type DireccionCercana, direccionCercana } from '../utilidades/direccion-cercana';
import { type Lugar, lugarDeGoogle } from '../utilidades/lugar-google';

export interface PlaceResult {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  lugar: Lugar;
}

/** Centro de Lima: los resultados se priorizan cerca de la operación (no se excluye el resto). */
const LIMA_BIAS = { center: { lat: -12.0464, lng: -77.0428 }, radius: 50_000 };
const MAX_RESULTS = 5;

/** Un renglón de la lista: la calle o el negocio, y en gris dónde queda. `abrir` trae sus coordenadas. */
export interface Sugerencia { id: string; nombre: string; detalle: string; abrir: () => Promise<PlaceResult | null> }

/** Al elegir una sugerencia el nombre ya se sabe: pedirlo otra vez pasaría la consulta a la tarifa cara. */
const CAMPOS = ['formattedAddress', 'addressComponents', 'location'];
const CAMPOS_BUSQUEDA = ['id', 'displayName', ...CAMPOS];
const sinPais = (texto: string) => texto.replace(/,? *(Perú|Peru)$/i, '');

function resultado(place: google.maps.places.Place, nombre?: string): PlaceResult | null {
  const { location } = place;
  if (!location) return null;
  return {
    id: place.id, name: nombre ?? place.displayName ?? 'Lugar sin nombre', address: place.formattedAddress ?? '',
    latitude: location.lat(), longitude: location.lng(), lugar: lugarDeGoogle(place.addressComponents ?? []),
  };
}

/**
 * Las mismas sugerencias que da Google Maps: la calle en cada distrito donde existe. Se piden solo al pulsar
 * Enter o «Buscar», nunca mientras se escribe, y las coordenadas solo de la que se elige.
 * Si no hay ninguna, se busca por texto, que tolera más lo mal escrito.
 */
export async function searchPlaces(query: string): Promise<Sugerencia[]> {
  const text = query.trim();
  if (text.length < 3) return [];
  const clave = text.toLocaleLowerCase('es');
  const hallados = buscados.get(clave) ?? await consultar(text);
  buscados.set(clave, hallados);
  return hallados;
}
/** Repetir la misma búsqueda no vuelve a gastar la cuota. Dura hasta recargar la página. */
const buscados = new Map<string, Sugerencia[]>();

async function consultar(text: string): Promise<Sugerencia[]> {
  const { Place, AutocompleteSuggestion, AutocompleteSessionToken } = await loadPlacesLibrary();
  const { suggestions } = await contando('SUGERENCIAS', AutocompleteSuggestion.fetchAutocompleteSuggestions({
    input: text, includedRegionCodes: ['pe'], locationBias: LIMA_BIAS, language: 'es', region: 'pe', sessionToken: new AutocompleteSessionToken(),
  }));
  const sugeridas = suggestions.flatMap(({ placePrediction }) => {
    if (!placePrediction) return [];
    const nombre = placePrediction.mainText?.text ?? placePrediction.text.text;
    return [{
      id: placePrediction.placeId, nombre, detalle: sinPais(placePrediction.secondaryText?.text ?? ''),
      abrir: async () => resultado((await contando('DETALLE', placePrediction.toPlace().fetchFields({ fields: CAMPOS }))).place, nombre),
    }];
  });
  if (sugeridas.length > 0) return sugeridas;
  const { places } = await contando('TEXTO', Place.searchByText({ textQuery: text, fields: CAMPOS_BUSQUEDA, locationBias: LIMA_BIAS, maxResultCount: MAX_RESULTS, language: 'es', region: 'pe' }));
  return places.flatMap((place) => {
    const lugar = resultado(place);
    return lugar ? [{ id: lugar.id, nombre: lugar.name, detalle: sinPais(lugar.address), abrir: async () => lugar }] : [];
  });
}

/** Radio en el que se busca una calle conocida alrededor del marcador. */
const RADIO_CERCA_M = 150;

/** Dirección aproximada de un punto, según los lugares de Google más cercanos. */
export async function direccionDelPunto({ latitude, longitude }: { latitude: number; longitude: number }): Promise<DireccionCercana | null> {
  const { Place, SearchNearbyRankPreference } = await loadPlacesLibrary();
  const { places } = await contando('CERCANAS', Place.searchNearby({
    fields: ['addressComponents'], locationRestriction: { center: { lat: latitude, lng: longitude }, radius: RADIO_CERCA_M },
    maxResultCount: MAX_RESULTS, rankPreference: SearchNearbyRankPreference.DISTANCE, language: 'es', region: 'pe',
  }));
  return direccionCercana(places.map((place) => place.addressComponents ?? []));
}
