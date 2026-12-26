import { coordenadas, diaSiguiente, objeto, parseDia, parseId, texto } from '../../../comun/validaciones/campos';
import { type FiltroActividad, GRUPOS, type PuntoEquipo } from '../tipos/registro';

/** Nunca falla: al guardar, sin punto se sigue y queda anotado; al ingresar, el servicio de acceso lo exige. */
export function parseEquipo(value: unknown): PuntoEquipo {
  const raw = objeto(objeto(value).equipo);
  try {
    const punto = coordenadas(raw);
    const { accuracy } = raw;
    if (punto) {
      return { estado: 'OBTENIDA', punto,
        precisionM: typeof accuracy === 'number' && accuracy >= 0 && accuracy < 20_000_000 ? Math.round(accuracy) : null };
    }
  } catch { /* sin punto */ }
  return { estado: raw.motivo === 'BLOQUEADA' || raw.motivo === 'SIN_ACEPTAR' ? 'DENEGADA' : 'NO_DISPONIBLE', punto: null, precisionM: null };
}

export const parseMotivoCambio = (value: unknown): string | null => texto(objeto(value).motivo, 'Motivo', 300);

/** Un filtro desconocido no falla: muestra todo desde la primera página. */
export function parseActividad(query: unknown): FiltroActividad {
  const { grupo, buscar, pagina, desde, hasta, usuario, cliente } = objeto(query);
  const numero = Number(pagina);
  const ultimo = parseDia(hasta, 'La fecha final');
  const id = (valor: unknown, campo: string) => (valor === undefined || valor === '' ? null : parseId(valor, campo));
  return {
    grupo: GRUPOS.find((valor) => valor === grupo) ?? 'TODOS', buscar: texto(buscar, 'Búsqueda', 60),
    pagina: Number.isInteger(numero) && numero > 0 && numero <= 100_000 ? numero : 1,
    desde: parseDia(desde, 'La fecha inicial'), hasta: ultimo && diaSiguiente(ultimo), usuario: id(usuario, 'La persona'), cliente: id(cliente, 'El cliente'),
  };
}
