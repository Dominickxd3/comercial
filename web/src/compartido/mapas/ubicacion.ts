export interface Punto { latitude: number; longitude: number; accuracy: number }
/** Por qué no hay punto (queda en el historial). */
export interface SinPunto { motivo: 'BLOQUEADA' | 'SIN_ACEPTAR' | 'NO_DISPONIBLE' | 'TIEMPO' }

export const permisoUbicacion = async (): Promise<PermissionStatus | null> => {
  try { return await navigator.permissions.query({ name: 'geolocation' }); } catch { return null; }
};

/** Lo que vale una lectura al guardar: quien está en ruta ya puede estar con otro cliente. */
const VIGENCIA_MS = 60_000;
let ultima: { punto: Punto; hora: number } | null = null;
const vigente = (): Punto | null => (ultima && Date.now() - ultima.hora <= VIGENCIA_MS ? ultima.punto : null);
/** Se queda con la más reciente; entre dos casi iguales, con la más precisa. `hora` es cuándo se midió, no cuándo se pidió. */
function recordar(punto: Punto, hora: number): void {
  if (!ultima || hora - ultima.hora > 20_000 || (punto.accuracy <= ultima.punto.accuracy && hora >= ultima.hora - 20_000)) ultima = { punto, hora };
}

const leer = (options: PositionOptions) => new Promise<Punto | GeolocationPositionError>((resolve) => {
  navigator.geolocation.getCurrentPosition(
    ({ coords, timestamp }) => {
      const punto = { latitude: coords.latitude, longitude: coords.longitude, accuracy: coords.accuracy };
      recordar(punto, Math.min(timestamp, Date.now()));
      resolve(punto);
    }, resolve, options);
});

/** Con el punto aproximado en mano, lo que se espera por uno preciso. */
const GRACIA_MS = 700;

/** Pide el punto preciso y el aproximado a la vez: una computadora sin GPS no tiene que agotar primero la espera del preciso. */
async function leerPronto(esperaMs: number, antiguedadMs: number): Promise<Punto | GeolocationPositionError> {
  const precisa = leer({ enableHighAccuracy: true, timeout: esperaMs, maximumAge: 60_000 });
  const aproximada = leer({ enableHighAccuracy: false, timeout: esperaMs, maximumAge: antiguedadMs });
  const primera = await Promise.race([precisa.then((punto) => ({ punto, esPrecisa: true })), aproximada.then((punto) => ({ punto, esPrecisa: false }))]);
  if ('code' in primera.punto) return primera.esPrecisa ? aproximada : precisa;
  if (primera.esPrecisa) return primera.punto;
  const mejor = await Promise.race([precisa, new Promise<null>((resolve) => { setTimeout(() => resolve(null), GRACIA_MS); })]);
  return mejor && !('code' in mejor) ? mejor : primera.punto;
}

/** Si ya hay permiso, busca el punto de antemano y el navegador lo recuerda. No sale del equipo. */
export async function prepararPunto(): Promise<void> {
  if ('geolocation' in navigator && (await permisoUbicacion())?.state === 'granted') await leerPronto(10_000, 600_000);
}

/** Punto actual, o por qué no se obtuvo. `preguntar` deja que el navegador pida permiso; `pronto` acepta el aproximado, de hasta `antiguedadMs`, si el preciso tarda. */
export async function obtenerPunto({ preguntar, esperaMs, pronto = false, antiguedadMs = 600_000 }: { preguntar: boolean; esperaMs: number; pronto?: boolean; antiguedadMs?: number }): Promise<Punto | SinPunto> {
  if (!('geolocation' in navigator)) return { motivo: 'NO_DISPONIBLE' };
  const estado = (await permisoUbicacion())?.state;
  if (estado === 'denied') return { motivo: 'BLOQUEADA' };
  if (!preguntar && estado !== 'granted') return { motivo: 'SIN_ACEPTAR' };
  let leido = pronto ? await leerPronto(esperaMs, antiguedadMs) : await leer({ enableHighAccuracy: true, timeout: esperaMs, maximumAge: 60_000 });
  // Una computadora sin GPS suele fallar en alta precisión: se acepta el punto aproximado
  if (!pronto && 'code' in leido && leido.code !== 1) leido = await leer({ enableHighAccuracy: false, timeout: esperaMs, maximumAge: 600_000 });
  if (!('code' in leido)) return leido;
  if (leido.code === 1) return { motivo: (await permisoUbicacion())?.state === 'denied' ? 'BLOQUEADA' : 'SIN_ACEPTAR' };
  return { motivo: leido.code === 3 ? 'TIEMPO' : 'NO_DISPONIBLE' };
}

let preparando: Promise<void> | null = null;
/** Deja leída la ubicación mientras se llena un formulario, para no esperarla al guardar. Solo si ya hay permiso; no sale del equipo hasta guardar. */
export function prepararEquipo(): Promise<void> {
  preparando ??= (async () => {
    if ('geolocation' in navigator && (await permisoUbicacion())?.state === 'granted') await leerPronto(20_000, 15_000);
  })().finally(() => { preparando = null; });
  return preparando;
}

/** Dónde está el equipo al guardar: acompaña a todo cambio, también a los retiros y aprobaciones. Sin ella se guarda igual, con el motivo.
 * De hace un minuto como mucho; si ya está leída, no se espera. */
export const equipoActual = async (): Promise<Punto | SinPunto> => vigente() ?? obtenerPunto({ preguntar: true, esperaMs: 8_000, pronto: true, antiguedadMs: VIGENCIA_MS });
