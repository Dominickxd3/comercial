import { guardar, leer, vaciar } from './almacen';
import { dePaquete, type Paquete } from './paquete';

/** Lo mismo que dura una sesión: después, los datos de clientes ya no se muestran sin volver a ingresar. */
const VALE_MS = 12 * 3_600_000;
/** Solo lo que usa el vendedor en la calle. Lo de administración nunca se guarda en el equipo. */
const GUARDABLE = /^\/(clientes|carteras|resumen)/;
interface Lectura<T> { datos: T; fecha: number }

let cuenta: string | null = null;
export const fijarCuenta = (nueva: string | null): void => { cuenta = nueva; };
const clave = (ruta: string): string => `${cuenta}|${ruta}`;

async function vigente<T>(id: string): Promise<T | null> {
  try {
    const lectura = await leer<Lectura<T>>('lecturas', id);
    return lectura && Date.now() - lectura.fecha < VALE_MS ? lectura.datos : null;
  } catch { return null; }
}

/** El respaldo es una ayuda: si el navegador no deja guardar, el portal funciona igual con conexión. */
export async function respaldar(ruta: string, datos: unknown): Promise<void> {
  if (!cuenta || !GUARDABLE.test(ruta) || /[?&]q=[^&]/.test(ruta)) return;
  await guardar('lecturas', { datos, fecha: Date.now() }, clave(ruta)).catch(() => undefined);
}
export async function recuperar<T>(ruta: string): Promise<T | null> {
  if (!cuenta || !GUARDABLE.test(ruta)) return null;
  const directa = await vigente<T>(clave(ruta));
  if (directa) return directa;
  const paquete = await vigente<Paquete>(clave('paquete'));
  return paquete && dePaquete(paquete, ruta) as T | null;
}

export const respaldarPaquete = (paquete: Paquete): Promise<unknown> => guardar('lecturas', { datos: paquete, fecha: Date.now() }, clave('paquete')).catch(() => undefined);
export const respaldarSesion = (sesion: unknown): Promise<unknown> => guardar('lecturas', { datos: sesion, fecha: Date.now() }, 'sesion').catch(() => undefined);
export const recuperarSesion = <T>(): Promise<T | null> => vigente<T>('sesion');
/** Al salir no queda ningún dato de clientes en el equipo. Lo que falta subir no se toca. */
export const olvidarLecturas = (): Promise<unknown> => vaciar('lecturas').catch(() => undefined);
