export const SESION_CERRADA = 'gpc:sesion-cerrada';
/** Una llamada llegó o no llegó al servidor (detail: boolean). */
export const CONEXION = 'gpc:conexion';
/** Hay datos nuevos en el servidor (detail: 'todo' o 'accesos'). */
export const REFRESCAR = 'gpc:refrescar';
const avisarConexion = (hay: boolean) => window.dispatchEvent(new CustomEvent(CONEXION, { detail: hay }));

export class ErrorApi extends Error {
  constructor(message: string, readonly estado: number, readonly datos: Record<string, unknown> = {}) { super(message); }
}

/** Llamada a la API. La sesión viaja en una cookie que esta página no puede leer. */
export async function api<T>(ruta: string, { metodo = 'GET', cuerpo, senal, automatica = false }:
  { metodo?: string; cuerpo?: unknown; senal?: AbortSignal; /** La pide la página sola: no cuenta como uso de la sesión. */ automatica?: boolean } = {}): Promise<T> {
  const formulario = cuerpo instanceof FormData;
  const limite = AbortSignal.timeout(formulario ? 90_000 : 30_000);
  let respuesta: Response;
  try {
    respuesta = await fetch(`/api${ruta}`, {
      method: metodo, signal: senal ? AbortSignal.any([senal, limite]) : limite,
      headers: { ...(cuerpo !== undefined && !formulario && { 'Content-Type': 'application/json' }), ...(automatica && { 'X-Automatica': '1' }) },
      body: formulario ? cuerpo : cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined,
    });
  } catch (error) {
    if (senal?.aborted) throw error;
    avisarConexion(false);
    throw new ErrorApi('No hay conexión con el servidor. Revisa tu señal e intenta de nuevo.', 0);
  }
  // Un 502, 503 o 504 sin mensaje es del proxy: el portal no está al alcance
  const alcanzado = !(respuesta.status >= 502 && respuesta.status <= 504 && !respuesta.headers.get('content-type')?.includes('json'));
  avisarConexion(alcanzado);
  if (!alcanzado) throw new ErrorApi('No hay conexión con el servidor. Intenta de nuevo en un momento.', 0);
  const datos = await respuesta.json().catch(() => ({})) as Record<string, unknown>;
  if (respuesta.ok) return datos as T;
  const mensaje = respuesta.status === 429 && !/intentos/.test(String(datos.message)) ? 'Hiciste muchas consultas seguidas. Espera un minuto.'
    : respuesta.status >= 500 && respuesta.status !== 503 ? 'El servidor no pudo completar la acción. Intenta de nuevo en un momento.'
      : typeof datos.message === 'string' ? datos.message : 'No se pudo completar la acción.';
  if (respuesta.status === 401 && ruta !== '/sesion') window.dispatchEvent(new CustomEvent(SESION_CERRADA, { detail: mensaje }));
  throw new ErrorApi(mensaje, respuesta.status, datos);
}

export const mensajeDe = (error: unknown): string => (error instanceof Error ? error.message : 'No se pudo completar la acción.');
