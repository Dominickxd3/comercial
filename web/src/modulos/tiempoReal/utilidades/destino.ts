export interface Destino { a: string; filtros?: Record<string, string>; texto: string }

const PERMISOS = ['USUARIO_CREADO', 'USUARIO_MODIFICADO', 'CARTERA_ASIGNADA', 'CARTERA_RETIRADA'];
const RECHAZOS = ['INGRESO_RECHAZADO', 'FOTO_RECHAZADA'];

/** A qué pantalla lleva una notificación, ya filtrada en lo que avisa. */
export function destinoDe({ clienteId, accion, persona }: { clienteId: number | null; accion: string; persona: string | null }): Destino {
  if (clienteId !== null) return { a: `/clientes/${clienteId}`, texto: 'Ver cliente' };
  if (accion === 'ASIGNADOS') return { a: '/clientes', filtros: { filtro: 'nuevos' }, texto: 'Ver clientes nuevos' };
  const buscar = persona ?? '';
  if (PERMISOS.includes(accion)) return { a: '/usuarios', filtros: { buscar }, texto: 'Gestionar acceso' };
  return { a: '/auditoria', filtros: { grupo: RECHAZOS.includes(accion) ? 'RECHAZOS' : accion === 'EXPORTACION' ? 'PERMISOS' : 'INGRESOS', buscar }, texto: 'Ver en Auditoría' };
}
