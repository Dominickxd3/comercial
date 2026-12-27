export interface Lugar { latitude: number; longitude: number }
/** Lo que se ve: el centro, el acercamiento y si es foto satelital. */
export interface Vista extends Lugar { zoom: number; satelite: boolean }

export const ZOOM_MIN = 5;
export const ZOOM_MAX = 20;
const LADO = 256;

/**
 * Dirección del mapa que Google deja insertar sin clave, con el punto justo al centro y sin su marcador ni su tarjeta.
 * Solo lleva las coordenadas: ni el nombre ni el documento del cliente.
 */
export const direccionMapa = ({ latitude, longitude, zoom, satelite }: Vista): string =>
  `https://www.google.com/maps?${new URLSearchParams({ ll: `${latitude.toFixed(6)},${longitude.toFixed(6)}`, z: String(zoom), t: satelite ? 'h' : 'm', hl: 'es', output: 'embed' }).toString()}`;

/** Dónde cae un lugar en el plano de Google (Mercator), en píxeles de ese acercamiento. */
function plano({ latitude, longitude }: Lugar, zoom: number): { x: number; y: number } {
  const mundo = LADO * 2 ** zoom;
  const seno = Math.sin((latitude * Math.PI) / 180);
  return { x: ((longitude + 180) / 360) * mundo, y: (0.5 - Math.log((1 + seno) / (1 - seno)) / (4 * Math.PI)) * mundo };
}
/** A cuántos píxeles del centro se ve un lugar. */
export function desdeElCentro(lugar: Lugar, centro: Lugar, zoom: number): { x: number; y: number } {
  const a = plano(lugar, zoom);
  const b = plano(centro, zoom);
  return { x: a.x - b.x, y: a.y - b.y };
}
/** El lugar que está a esos píxeles del centro. */
export function lugarEn(centro: Lugar, x: number, y: number, zoom: number): Lugar {
  const mundo = LADO * 2 ** zoom;
  const origen = plano(centro, zoom);
  const n = Math.PI * (1 - (2 * (origen.y + y)) / mundo);
  return { latitude: (Math.atan(Math.sinh(n)) * 180) / Math.PI, longitude: ((origen.x + x) / mundo) * 360 - 180 };
}

/** El centro y el acercamiento con que entran todos los lugares, dejando un margen para los íconos. */
export function encuadre(lugares: Lugar[], ancho: number, alto: number): Lugar & { zoom: number } {
  const puntos = lugares.map((lugar) => plano(lugar, 0));
  const xs = puntos.map(({ x }) => x);
  const ys = puntos.map(({ y }) => y);
  const [izquierda, derecha, arriba, abajo] = [xs.reduce((a, b) => Math.min(a, b)), xs.reduce((a, b) => Math.max(a, b)), ys.reduce((a, b) => Math.min(a, b)), ys.reduce((a, b) => Math.max(a, b))];
  const cabe = Math.min(Math.max(ancho - 120, 80) / (derecha - izquierda || 1e-9), Math.max(alto - 160, 80) / (abajo - arriba || 1e-9));
  const zoom = Math.max(ZOOM_MIN, Math.min(17, Math.floor(Math.log2(cabe))));
  return { ...lugarEn({ latitude: 0, longitude: 0 }, (izquierda + derecha) / 2 - LADO / 2, (arriba + abajo) / 2 - LADO / 2, 0), zoom };
}

/** Al cambiar el acercamiento, lo que está a esos píxeles del centro se queda en su sitio: así se acerca hacia el puntero. */
export function acercarHacia<T extends Vista>(vista: T, zoom: number, x: number, y: number): T {
  const nuevo = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, zoom));
  return { ...vista, ...lugarEn(lugarEn(vista, x, y, vista.zoom), -x, -y, nuevo), zoom: nuevo };
}

const JUNTOS_PX = 44;
/** Desde aquí se ve cada uno, aunque se toquen. */
const ZOOM_SUELTOS = 18;
export interface Grupo<T> { x: number; y: number; marcas: T[] }
/** Lo que se ve en pantalla, con los que se taparían reunidos en uno. Con miles de clientes se dibujan solo unas decenas. */
export function agrupar<T extends Lugar & { id: string }>(marcas: T[], vista: Vista, ancho: number, alto: number, aparte: string | null): Grupo<T>[] {
  const grupos: Grupo<T>[] = [];
  for (const marca of marcas) {
    const { x, y } = desdeElCentro(marca, vista, vista.zoom);
    if (Math.abs(x) > ancho / 2 + 60 || Math.abs(y) > alto / 2 + 70) continue;
    const cerca = vista.zoom < ZOOM_SUELTOS && marca.id !== aparte ? grupos.find((uno) => uno.marcas[0]!.id !== aparte && Math.abs(uno.x - x) < JUNTOS_PX && Math.abs(uno.y - y) < JUNTOS_PX) : undefined;
    if (cerca) cerca.marcas.push(marca); else grupos.push({ x, y, marcas: [marca] });
  }
  return grupos;
}
