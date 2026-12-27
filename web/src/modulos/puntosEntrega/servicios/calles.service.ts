import type { Coordenadas } from '../componentes/MapaPunto';
import { type Alrededores, type DireccionCercana, direccionCercana, type Metros } from '../utilidades/direccion-cercana';
import type { Lugar } from '../utilidades/lugar-google';

/**
 * La calle de un punto, leída del mapa libre que el portal ya usa sin internet (OpenFreeMap). No pide clave ni cobra, y al
 * servidor del mapa solo le llega qué cuadro se abre, no el punto exacto ni de quién es.
 */
const ORIGEN = 'https://tiles.openfreemap.org/planet';
/** A veces la primera conexión se pierde: mejor varios intentos cortos que uno largo. */
const ESPERA_MS = 4_000;
/** Cuadros de unos 2 km con todas las calles y de unos 10 km con los distritos. */
const [ZOOM_CALLES, ZOOM_DISTRITOS] = [14, 12];
/** Por donde se llega a una puerta: ni rieles, ni el Metropolitano, ni sus rampas. */
const CALLES = new Set(['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'minor', 'service', 'path', 'track']);
const RIELES = /\b(metropolitano|metro de lima|t[uú]nel)\b/i;
const ZONAS = new Set(['suburb', 'city', 'town', 'village']);

const pedir = async (url: string): Promise<Response> => {
  const una = async () => { const respuesta = await fetch(url, { signal: AbortSignal.timeout(ESPERA_MS) }); if (!respuesta.ok) throw new Error(`Mapa: ${respuesta.status}`); return respuesta; };
  return una().catch(una).catch(una);
};
/** Lo que falla no se recuerda: la próxima vez se vuelve a pedir. */
function recordando<T>(pide: (clave: string) => Promise<T>): (clave: string) => Promise<T> {
  const guardado = new Map<string, Promise<T>>();
  return (clave) => {
    const previo = guardado.get(clave);
    if (previo) return previo;
    const nuevo = pide(clave);
    guardado.set(clave, nuevo);
    if (guardado.size > 12) guardado.delete(guardado.keys().next().value!);
    nuevo.catch(() => guardado.delete(clave));
    return nuevo;
  };
}
const direccionCuadros = recordando(async (url) => ((await (await pedir(url)).json()) as { tiles: string[] }).tiles[0]!);
const cuadro = recordando(async (ruta) => {
  const [plantilla, { VectorTile }, { PbfReader }] = await Promise.all([direccionCuadros(ORIGEN), import('@mapbox/vector-tile'), import('pbf')]);
  const [z, x, y] = ruta.split('/');
  const datos = await (await pedir(plantilla.replace('{z}', z!).replace('{x}', x!).replace('{y}', y!))).arrayBuffer();
  return new VectorTile(new PbfReader(new Uint8Array(datos)));
});

/** Al abrir la ficha se deja listo, para que la primera vez también responda rápido. */
export const prepararCalles = (): void => { void direccionCuadros(ORIGEN).catch(() => undefined); };

const plano = ({ latitude, longitude }: Coordenadas): { x: number; y: number } => {
  const seno = Math.sin((latitude * Math.PI) / 180);
  return { x: (longitude + 180) / 360, y: 0.5 - Math.log((1 + seno) / (1 - seno)) / (4 * Math.PI) };
};
const VUELTA_M = 40_075_017;

async function leer(punto: Coordenadas, zoom: number) {
  const { x, y } = plano(punto);
  const lados = 2 ** zoom;
  const [cx, cy] = [Math.floor(x * lados), Math.floor(y * lados)];
  const mapa = await cuadro(`${zoom}/${cx}/${cy}`);
  const metros = (VUELTA_M * Math.cos((punto.latitude * Math.PI) / 180)) / lados;
  return (capa: string): { datos: Record<string, unknown>; lineas: Metros[][] }[] => {
    const hoja = mapa.layers[capa];
    if (!hoja) return [];
    const aMetros = (p: { x: number; y: number }): Metros => [(p.x / hoja.extent - (x * lados - cx)) * metros, ((y * lados - cy) - p.y / hoja.extent) * metros];
    return Array.from({ length: hoja.length }, (_, i) => { const pieza = hoja.feature(i); return { datos: pieza.properties, lineas: pieza.loadGeometry().map((linea) => linea.map(aMetros)) }; });
  };
}
const texto = (valor: unknown): string => (typeof valor === 'string' || typeof valor === 'number' ? String(valor).trim() : '');

/** Calle y distrito del punto. `partida`: el último lugar cuyo distrito ya se sabe. */
export async function direccionDelPunto(punto: Coordenadas, partida: (Lugar & { punto: Coordenadas }) | null): Promise<DireccionCercana | null> {
  const [cerca, lejos] = await Promise.all([leer(punto, ZOOM_CALLES), leer(punto, ZOOM_DISTRITOS)]);
  const alrededores: Alrededores = {
    calles: cerca('transportation_name').flatMap(({ datos, lineas }) => { const nombre = CALLES.has(texto(datos.class)) ? texto(datos.name) : ''; return nombre && !RIELES.test(nombre) ? lineas.map((linea) => ({ nombre, linea })) : []; }),
    numeros: cerca('housenumber').flatMap(({ datos, lineas }) => (lineas[0]?.[0] ? [{ numero: texto(datos.housenumber), en: lineas[0][0] }] : [])),
    zonas: lejos('place').flatMap(({ datos, lineas }) => (ZONAS.has(texto(datos.class)) && lineas[0]?.[0] ? [{ nombre: texto(datos.name), en: lineas[0][0] }] : [])),
    limites: lejos('boundary').filter(({ datos }) => Number(datos.admin_level) <= 8).flatMap(({ lineas }) => lineas),
  };
  const aqui = plano(punto);
  const antes = partida && plano(partida.punto);
  const mundo = VUELTA_M * Math.cos((punto.latitude * Math.PI) / 180);
  return direccionCercana(alrededores, partida && antes && { departamento: partida.departamento, provincia: partida.provincia, distrito: partida.distrito, en: [(antes.x - aqui.x) * mundo, (aqui.y - antes.y) * mundo] });
}
