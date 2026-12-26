import type { Cambio } from '../tipos/cliente';

type Hecho = Pick<Cambio, 'operacion' | 'sobre'>;

const SOBRE: Record<Cambio['sobre'], { nombre: string; final: 'o' | 'a'; icono: string }> = {
  CONTACTO: { nombre: 'Contacto', final: 'o', icono: 'pi-user' }, FOTO: { nombre: 'Foto', final: 'a', icono: 'pi-camera' },
  PUNTO: { nombre: 'Ubicación', final: 'a', icono: 'pi-map-marker' }, CLASIFICACION: { nombre: 'Clasificación', final: 'a', icono: 'pi-tag' },
};
const HECHO: Record<string, string> = { CREAR: 'registrad', MODIFICAR: 'actualizad', CONFIRMAR: 'confirmad', VALIDAR: 'aprobad', RETIRAR: 'anulad', RESTAURAR: 'restaurad' };

/** «Contacto registrado», «Foto anulada». */
export function tituloDe({ operacion, sobre }: Hecho): string {
  if (operacion === 'OBSERVAR') return 'Corrección solicitada';
  const { nombre, final } = SOBRE[sobre];
  return HECHO[operacion] ? `${nombre} ${HECHO[operacion]}${final}` : nombre;
}
export const iconoDe = ({ sobre }: Hecho): string => SOBRE[sobre].icono;

const DIA = new Intl.DateTimeFormat('es-PE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const HORA = new Intl.DateTimeFormat('es-PE', { hour: '2-digit', minute: '2-digit' });
export const horaDe = (fecha: string): string => HORA.format(new Date(fecha));

/** Los cambios de cada día, en el orden en que llegan. */
export function porDia<T extends { fecha: string }>(cambios: T[], ahora = new Date()): { dia: string; cambios: T[] }[] {
  const ayer = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() - 1);
  const grupos = new Map<string, T[]>();
  for (const cambio of cambios) {
    const fecha = new Date(cambio.fecha);
    const largo = DIA.format(fecha);
    const dia = fecha.toDateString() === ahora.toDateString() ? 'Hoy' : fecha.toDateString() === ayer.toDateString() ? 'Ayer' : largo.charAt(0).toUpperCase() + largo.slice(1);
    grupos.set(dia, [...grupos.get(dia) ?? [], cambio]);
  }
  return [...grupos].map(([dia, suyos]) => ({ dia, cambios: suyos }));
}
