import { nombreCorto } from '../../../comun/texto/nombre';
import type { FilaNovedad, Nivel, Novedad } from '../tipos/novedad';

const ACCESO: Record<string, [string, Nivel]> = {
  INGRESO: ['Ingresó al portal', 'success'], SALIDA: ['Cerró sesión', 'info'], SESION_VENCIDA: ['Sesión expirada', 'info'], INGRESO_RECHAZADO: ['Ingreso rechazado', 'error'],
  FOTO_RECHAZADA: ['Foto bloqueada por seguridad', 'error'],
  SESION_REEMPLAZADA: ['Sesión abierta en otro equipo', 'warn'], USUARIO_CREADO: ['Acceso creado', 'info'], USUARIO_MODIFICADO: ['Acceso modificado', 'info'],
  ACCESO_SOLICITADO: ['Pide acceso al portal', 'warn'], ACCESO_NEGADO: ['Solicitud de acceso rechazada', 'info'],
  PERMISOS_CAMBIADOS: ['Permisos cambiados', 'info'],
  CLAVE_MAPA: ['Clave del mapa cambiada', 'warn'],
  EXPORTACION: ['Exportó clientes a Excel', 'info'],
  CARTERA_ASIGNADA: ['Cartera asignada', 'info'], CARTERA_RETIRADA: ['Cartera retirada', 'info'],
};
const SOBRE: Record<string, string> = { PUNTO: 'Ubicación', FOTO: 'Fotografía', CONTACTO: 'Contacto', CLASIFICACION: 'Clasificación' };
const HECHO: Record<string, string> = { CREAR: 'registrada', MODIFICAR: 'actualizada', CONFIRMAR: 'confirmada', RETIRAR: 'retirada', RESTAURAR: 'restaurada' };

function encabezado({ origen, accion, sobre }: FilaNovedad): [string, Nivel] {
  if (origen === 'ACCESO') return ACCESO[accion] ?? ['Cambio de acceso', 'info'];
  if (accion === 'OBSERVAR') return ['Piden corregir un registro', 'warn'];
  if (accion === 'VALIDAR') return ['Registro aprobado', 'success'];
  const hecho = HECHO[accion] ?? 'actualizada';
  return [`${SOBRE[sobre ?? ''] ?? 'Ficha'} ${sobre === 'CONTACTO' ? hecho.replace(/a$/, 'o') : hecho}`, 'info'];
}

const DEL_ERP: Record<string, [string, string, Nivel]> = {
  ASIGNADOS: ['Nuevo cliente asignado', 'clientes nuevos asignados', 'info'], REACTIVADOS: ['Cliente reactivado', 'clientes reactivados', 'success'],
  INACTIVADOS: ['Cliente inactivado', 'clientes inactivados', 'warn'],
};
/** Que un cliente salga le toca verlo a quien supervisa; al vendedor le queda en la campana, sin interrumpirlo. */
const SUPERVISAN = ['ADMIN', 'SUPERVISOR'];

/** Convierte un registro de auditoría en el aviso que ve una persona. */
export function redactar(fila: FilaNovedad, yo: number, rol: string): Novedad {
  if (fila.origen === 'ERP') {
    const [cuantos = '1', cartera = ''] = (fila.detalle ?? '').split('|');
    const [uno, varios, nivel] = DEL_ERP[fila.accion]!;
    const sale = fila.accion === 'INACTIVADOS';
    // La ficha de un cliente inactivado ya no se abre
    return { id: `E${fila.id}`, fecha: fila.fecha, nivel, titulo: cuantos === '1' ? uno : `${cuantos} ${varios}`, texto: [fila.cliente, cartera].filter(Boolean).join(' · '),
      clienteId: sale ? null : fila.clienteId, accion: fila.accion, persona: null, propia: false, alerta: !sale || SUPERVISAN.includes(rol) };
  }
  const [titulo, nivel] = encabezado(fila);
  const quien = fila.persona && nombreCorto(fila.persona);
  // Quien pide acceso todavía no es usuario: su nombre viene en el detalle y `persona` es su cuenta
  const pide = fila.accion === 'ACCESO_SOLICITADO' || fila.accion === 'ACCESO_NEGADO';
  const partes = pide ? [fila.detalle && nombreCorto(fila.detalle), fila.persona] : fila.origen === 'CLIENTE' ? [fila.cliente, fila.accion === 'OBSERVAR' ? fila.detalle : null, quien] : [quien, fila.accion === 'INGRESO' ? null : fila.detalle];
  return {
    id: `${fila.origen === 'CLIENTE' ? 'H' : 'A'}${fila.id}`, fecha: fila.fecha, nivel, titulo, texto: partes.filter(Boolean).join(' · '), clienteId: fila.clienteId,
    accion: fila.accion, persona: fila.persona, propia: fila.autorId === yo, alerta: fila.accion !== 'SALIDA' && fila.accion !== 'SESION_VENCIDA',
  };
}

/** Lo de accesos es solo del administrador; lo de clientes, de quien puede ver esa cartera. */
export function leToca(fila: FilaNovedad, rol: string, carteras: Set<string> | undefined): boolean {
  if (rol === 'ADMIN') return true;
  if (fila.origen === 'ACCESO') return false;
  return rol === 'DISTRIBUCION' || (fila.cartera !== null && Boolean(carteras?.has(fila.cartera)));
}
