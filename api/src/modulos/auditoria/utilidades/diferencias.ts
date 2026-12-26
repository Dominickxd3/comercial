import type { FilaHistorial } from '../tipos/registro';
import { distanciaM } from './distancia';

export interface Diferencia { campo: string; antes: string | null; despues: string | null }

const CAMPOS: Record<string, string> = {
  clasificacion: 'Clasificación', clientePrincipal: 'Cliente principal', nombre: 'Nombre', direccion: 'Dirección', distrito: 'Distrito', provincia: 'Provincia',
  departamento: 'Departamento', referencia: 'Referencia', horario: 'Horario', notas: 'Observaciones', cargo: 'Cargo', telefono: 'Teléfono', whatsapp: 'WhatsApp', correo: 'Correo',
};

/** El historial del cliente ya lo dice con sus palabras; la auditoría lo muestra tal cual. */
const DE_AUDITORIA: Record<string, string> = { estado: 'Estado', tipo: 'Tipo de foto', origen: 'Origen de la foto' };

function leer(json: string | null): Record<string, unknown> {
  try { return (JSON.parse(json ?? '{}') ?? {}) as Record<string, unknown>; } catch { return {}; }
}
const valor = (dato: unknown): string | null => (typeof dato === 'string' && dato !== '' ? dato : null);

/** Qué cambió en un guardado, campo por campo. Solo datos del cliente: nada sobre el equipo de quien guardó.
 * De un dato retirado devuelve lo que tenía. `completo` es para la auditoría: incluye también el estado y el tipo de foto. */
export function diferenciasDe({ operacion, anteriores, nuevos, latAntes, lonAntes, latNueva, lonNueva }:
  Pick<FilaHistorial, 'anteriores' | 'nuevos' | 'latAntes' | 'lonAntes' | 'latNueva' | 'lonNueva'> & { operacion: string }, completo = false): Diferencia[] {
  const conAnteriores = completo || operacion === 'RETIRAR';
  const [antes, despues] = [leer(anteriores), leer(nuevos)];
  const lista = Object.entries(completo ? { ...CAMPOS, ...DE_AUDITORIA } : CAMPOS).filter(([clave]) => clave in despues || (conAnteriores && clave in antes))
    .map(([clave, campo]) => ({ campo, antes: valor(antes[clave]), despues: valor(despues[clave]) }))
    .filter((cambio) => cambio.antes !== cambio.despues);
  if (latAntes !== null && lonAntes !== null && latNueva !== null && lonNueva !== null) {
    const metros = distanciaM({ latitude: latAntes, longitude: lonAntes }, { latitude: latNueva, longitude: lonNueva });
    if (metros > 0) lista.push({ campo: 'Marcador', antes: null, despues: `se movió ${metros.toLocaleString('es-PE')} m` });
  }
  return lista;
}
