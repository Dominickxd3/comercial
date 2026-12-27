import { describirMovimiento } from './resumen';

export type Sobre = 'PUNTO' | 'FOTO' | 'CONTACTO' | 'CLASIFICACION';
export interface Movimiento { id: string; fecha: string; operacion: string; sobre: Sobre; persona: string; clienteId: number; cliente: string }
export interface Hecho { texto: string; icono: string; tono?: 'listo' | 'error' }
export interface Visita { id: string; fecha: string; persona: string; clienteId: number; cliente: string; hechos: Hecho[];
  /** Lo mismo en cuatro casillas fijas: ubicación, fotos, contacto y resultado. */
  casillas: (Hecho | null)[] }

const DIA = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' });
const ICONO: Record<Sobre, string> = { PUNTO: 'pi-map-marker', FOTO: 'pi-camera', CONTACTO: 'pi-user', CLASIFICACION: 'pi-tag' };
const VARIOS: Partial<Record<Sobre, string>> = { FOTO: 'fotografías', CONTACTO: 'contactos' };
/** En el orden de la ficha del cliente. */
const ORDEN: Sobre[] = ['CLASIFICACION', 'PUNTO', 'FOTO', 'CONTACTO'];
const esRevision = (operacion: string): boolean => operacion === 'VALIDAR' || operacion === 'OBSERVAR';

function hechosDe(movimientos: Movimiento[]): Hecho[] {
  const confirmo = movimientos.some(({ operacion }) => operacion === 'CONFIRMAR');
  const grupos = new Map<string, Movimiento[]>();
  for (const uno of movimientos) {
    // Confirmar la ubicación ya dice que se registró
    if (confirmo && uno.sobre === 'PUNTO' && ['CREAR', 'MODIFICAR'].includes(uno.operacion)) continue;
    const clave = `${uno.operacion}|${uno.sobre}`;
    grupos.set(clave, [...grupos.get(clave) ?? [], uno]);
  }
  const puesto = ({ operacion, sobre }: Movimiento): number => (esRevision(operacion) ? ORDEN.length : ORDEN.indexOf(sobre));
  return [...grupos.values()].sort(([a], [b]) => puesto(a!) - puesto(b!)).map((grupo): Hecho => {
    const { operacion, sobre } = grupo[0]!;
    const texto = describirMovimiento(operacion, sobre);
    if (operacion === 'VALIDAR') return { texto, icono: 'pi-check-circle', tono: 'listo' };
    if (operacion === 'OBSERVAR') return { texto, icono: 'pi-exclamation-circle', tono: 'error' };
    // Guardar cinco veces el mismo contacto no son cinco contactos: solo se cuenta lo nuevo
    const varios = operacion === 'CREAR' && grupo.length > 1 ? VARIOS[sobre] : undefined;
    return { texto: varios ? `${texto.split(' ')[0]} ${grupo.length} ${varios}` : texto, icono: ICONO[sobre] };
  });
}

const NOMBRE = { PUNTO: ['Ubicación', 'a'], FOTO: ['Foto', 'a'], CONTACTO: ['Contacto', 'o'] } as const;
const QUEDO: [string, string][] = [['CONFIRMAR', 'confirmad'], ['CREAR', 'registrad'], ['MODIFICAR', 'actualizad'], ['RESTAURAR', 'restaurad'], ['RETIRAR', 'retirad']];

/** De cada tema, solo lo más importante: el detalle completo está en `hechos`. */
function casillasDe(movimientos: Movimiento[]): (Hecho | null)[] {
  const temas = (['PUNTO', 'FOTO', 'CONTACTO'] as const).map((sobre): Hecho | null => {
    const suyos = movimientos.filter((uno) => uno.sobre === sobre && !esRevision(uno.operacion));
    const nuevos = suyos.filter(({ operacion }) => operacion === 'CREAR').length;
    if (sobre !== 'PUNTO' && nuevos > 1) return { texto: `${nuevos} ${sobre === 'FOTO' ? 'fotos' : 'contactos'}`, icono: ICONO[sobre] };
    const quedo = QUEDO.find(([operacion]) => suyos.some((uno) => uno.operacion === operacion));
    return quedo ? { texto: `${NOMBRE[sobre][0]} ${quedo[1]}${NOMBRE[sobre][1]}`, icono: ICONO[sobre] } : null;
  });
  // Llegan del más nuevo al más antiguo: vale la última revisión
  const revision = movimientos.find(({ operacion }) => esRevision(operacion))?.operacion;
  const resultado: Hecho | null = revision === 'VALIDAR' ? { texto: 'Aprobado', icono: 'pi-check-circle', tono: 'listo' }
    : revision === 'OBSERVAR' ? { texto: 'Por corregir', icono: 'pi-exclamation-circle', tono: 'error' }
      : movimientos.some(({ sobre }) => sobre === 'CLASIFICACION') ? { texto: 'Clasificado', icono: ICONO.CLASIFICACION } : null;
  return [...temas, resultado];
}

/** Lo que una persona hizo en un cliente durante un día es una sola fila, con la hora de lo último. Llegan del más nuevo al más antiguo. */
export function visitasDe(movimientos: Movimiento[], cuantas: number): Visita[] {
  const visitas = new Map<string, Movimiento[]>();
  for (const uno of movimientos) {
    const clave = `${uno.clienteId}|${uno.persona}|${DIA.format(new Date(uno.fecha))}`;
    visitas.set(clave, [...visitas.get(clave) ?? [], uno]);
  }
  return [...visitas.values()].slice(0, cuantas).map((grupo) => {
    const { id, fecha, persona, clienteId, cliente } = grupo[0]!;
    return { id, fecha, persona, clienteId, cliente, hechos: hechosDe(grupo), casillas: casillasDe(grupo) };
  });
}
