import { ErrorApi } from '../../../compartido/api/api';
import { descartar, encolar, type Envio, type Pendiente, pendientesDe, reemplazar } from './cola';
import { enviar, versionDe } from './enviar';

const CUANDO = new Intl.DateTimeFormat('es-PE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
/** Problemas del camino, no del dato: se vuelve a intentar solo. */
const pasajero = (error: unknown): boolean => !(error instanceof ErrorApi) || error.estado === 0 || error.estado === 401 || error.estado === 429 || error.estado >= 500;
const mismoDestino = (a: Envio, b: Envio): boolean => a.tipo === b.tipo && a.ruta === b.ruta
  && ((a.tipo === 'PUNTO' && b.tipo === 'PUNTO' && a.puntoId === b.puntoId) || (a.tipo === 'CONTACTO' && b.tipo === 'CONTACTO' && a.contactoId === b.contactoId && a.contactoId !== null));

export interface Resultado { id: number; enCola: boolean }

/** Guarda en el servidor; sin conexión, en el equipo. Si el cliente ya tiene algo esperando, se pone detrás para no cambiar el orden. */
export async function registrar(cuenta: string, envio: Envio): Promise<Resultado> {
  const cola = (await pendientesDe(cuenta)).filter(({ ruta }) => ruta === envio.ruta);
  const enEspera = cola.filter(({ error }) => error === null);
  if (envio.tipo === 'PUNTO' && envio.puntoId !== null && envio.puntoId < 0) {
    // Corrige un punto que todavía no sube: se cambia ahí mismo
    const suyo = cola.find(({ id }) => id === -envio.puntoId!);
    if (suyo?.tipo === 'PUNTO') { await reemplazar({ ...suyo, datos: envio.datos, equipo: envio.equipo, error: null }); return { id: envio.puntoId, enCola: true }; }
  }
  if (enEspera.length === 0 && navigator.onLine) {
    try {
      const id = await enviar(envio);
      // Reemplaza lo que el servidor había rechazado para este mismo dato
      for (const vieja of cola.filter((otra) => mismoDestino(otra, envio))) await descartar(vieja.id);
      return { id, enCola: false };
    } catch (error) { if (!(error instanceof ErrorApi) || error.estado !== 0) throw error; }
  }
  const repetida = enEspera.find((otra) => mismoDestino(otra, envio) && (envio.tipo !== 'PUNTO' || envio.puntoId !== null));
  if (repetida) {
    await reemplazar({ ...repetida, ...envio, ...(repetida.tipo === 'PUNTO' && { version: repetida.version }) } as Pendiente);
    return { id: envio.tipo === 'PUNTO' ? envio.puntoId! : repetida.id, enCola: true };
  }
  const id = await encolar(cuenta, envio);
  return { id: envio.tipo === 'FOTO' && envio.puntoId !== null ? envio.puntoId : -id, enCola: true };
}

async function vaciarCola(cuenta: string): Promise<number> {
  let subidos = 0;
  const detenidos = new Set<string>();
  // Se relee en cada vuelta: enviar un punto cambia a los que dependen de él
  for (;;) {
    const cola = await pendientesDe(cuenta);
    for (const { ruta, error } of cola) if (error) detenidos.add(ruta);
    const siguiente = cola.find(({ ruta }) => !detenidos.has(ruta));
    if (!siguiente) return subidos;
    const { ruta, tipo } = siguiente;
    const delPunto = tipo === 'CONTACTO' ? null : siguiente.puntoId;
    const despues = cola.filter((otro) => otro.id > siguiente.id && otro.ruta === ruta);
    const editan = despues.filter((otro) => otro.tipo === 'PUNTO' && delPunto !== null && otro.puntoId === delPunto);
    try {
      const antes = editan.length > 0 ? await versionDe(ruta, delPunto!) : null;
      const id = await enviar(siguiente, `Registrado sin conexión el ${CUANDO.format(siguiente.creado)}`);
      const version = editan.length > 0 ? await versionDe(ruta, id) : null;
      for (const otro of despues) {
        // El punto ya tiene su número definitivo
        if (tipo === 'PUNTO' && siguiente.puntoId === null) {
          if (otro.tipo === 'CONTACTO' ? otro.datos.puntoId === -siguiente.id : otro.puntoId === -siguiente.id) {
            await reemplazar(otro.tipo === 'CONTACTO' ? { ...otro, datos: { ...otro.datos, puntoId: id } } : { ...otro, puntoId: id });
          }
        // Lo cambió este mismo envío: no es un conflicto con otra persona
        } else if (otro.tipo === 'PUNTO' && otro.version === antes && version && otro.puntoId === id) await reemplazar({ ...otro, version });
      }
      await descartar(siguiente.id);
      subidos += 1;
    } catch (error) {
      if (pasajero(error)) return subidos;
      await reemplazar({ ...siguiente, error: (error as Error).message });
      detenidos.add(ruta);
    }
  }
}

/** Sube en orden todo lo guardado en el equipo. Con varias pestañas abiertas, solo una lo hace. */
export function sincronizar(cuenta: string): Promise<number> {
  if (!navigator.locks) return vaciarCola(cuenta);
  return navigator.locks.request('gpc-cola', { ifAvailable: true }, async (turno): Promise<number> => (turno ? vaciarCola(cuenta) : 0)) as unknown as Promise<number>;
}
