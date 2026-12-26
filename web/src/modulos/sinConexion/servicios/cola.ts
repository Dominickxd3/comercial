import { borrar, guardar, todos } from '../../../compartido/sinConexion/almacen';
import type { Punto as Lugar, SinPunto } from '../../../compartido/mapas/ubicacion';
import type { Foto } from '../../cartera/tipos/cliente';
import type { DatosPunto } from '../../puntosEntrega/servicios/puntos.service';

export const COLA_CAMBIO = 'gpc:cola';
export interface DatosContacto { nombre: string; cargo: string; telefono: string; whatsapp: string; correo: string; puntoId: number | null }

/** Un guardado que se puede enviar ahora o después. Un `puntoId` negativo es un punto que todavía está en la cola. */
export type Envio = { ruta: string; clienteId: number; cliente: string } & (
  | { tipo: 'PUNTO'; puntoId: number | null; version: string; datos: DatosPunto; equipo: Lugar | SinPunto }
  | { tipo: 'FOTO'; puntoId: number | null; clave: string; muestra: Foto['tipo']; origen: Foto['origen']; imagen: Blob; borrador: DatosPunto; reemplaza: string | null; equipo: Lugar | SinPunto }
  | { tipo: 'CONTACTO'; contactoId: number | null; datos: DatosContacto; equipo: Lugar | SinPunto });
/** `error`: el servidor lo rechazó y la persona tiene que decidir. null = espera conexión. */
export type Pendiente = Envio & { id: number; cuenta: string; creado: number; error: string | null };

const avisar = () => window.dispatchEvent(new Event(COLA_CAMBIO));

export async function pendientesDe(cuenta: string): Promise<Pendiente[]> {
  return (await todos<Pendiente>('cola').catch(() => [])).filter((pendiente) => pendiente.cuenta === cuenta);
}
export async function encolar(cuenta: string, envio: Envio): Promise<number> {
  try {
    const id = Number(await guardar('cola', { ...envio, cuenta, creado: Date.now(), error: null }));
    // Pide al navegador que no borre esto si le falta espacio
    void navigator.storage?.persist?.().catch(() => false);
    avisar();
    return id;
  } catch {
    throw new Error('No hay conexión y este navegador no permite guardar aquí. No cierres la página e intenta de nuevo cuando tengas señal.');
  }
}
export async function reemplazar(pendiente: Pendiente): Promise<void> { await guardar('cola', pendiente); avisar(); }
export async function descartar(id: number): Promise<void> { await borrar('cola', id); avisar(); }
