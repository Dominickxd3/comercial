import { type Columna, libroExcel } from '../../../comun/excel/libro';
import type { FilaActividad } from '../tipos/registro';
import type { Diferencia } from './diferencias';

type Fila = FilaActividad & { diferencias: Diferencia[] };
const EVENTO: Record<string, string> = {
  INGRESO: 'Ingreso', SALIDA: 'Cierre de sesión', SESION_VENCIDA: 'Sesión expirada', SESION_REEMPLAZADA: 'Sesión abierta en otro equipo', INGRESO_RECHAZADO: 'Ingreso rechazado',
  FOTO_RECHAZADA: 'Foto bloqueada', USUARIO_CREADO: 'Acceso creado', USUARIO_MODIFICADO: 'Acceso modificado', CARTERA_ASIGNADA: 'Cartera asignada', CARTERA_RETIRADA: 'Cartera retirada',
  ACCESO_SOLICITADO: 'Pidió acceso', ACCESO_NEGADO: 'Solicitud rechazada', EXPORTACION: 'Exportación', CLAVE_MAPA: 'Cambio de clave del mapa', PERMISOS_CAMBIADOS: 'Permisos cambiados', CREAR: 'Registró', MODIFICAR: 'Modificó', CONFIRMAR: 'Confirmó', OBSERVAR: 'Pidió corregir', VALIDAR: 'Aprobó', RETIRAR: 'Retiró', RESTAURAR: 'Restauró',
};
const SOBRE: Record<string, string> = { PUNTO: 'dirección', FOTO: 'fotografía', CONTACTO: 'contacto', CLASIFICACION: 'clasificación' };

const COLUMNAS: Columna<Fila>[] = [
  ['Fecha y hora', 20, (f) => f.fecha], ['Persona', 32, (f) => f.persona], ['Cuenta', 18, (f) => f.cuenta], ['Rol', 14, (f) => f.rol], ['Cartera', 26, (f) => f.cartera],
  ['Evento', 28, (f) => [EVENTO[f.evento] ?? f.evento, f.sobre && SOBRE[f.sobre]].filter(Boolean).join(' ')], ['Cliente', 40, (f) => f.cliente], ['Detalle', 36, (f) => f.detalle],
  ['Cambios', 60, (f) => f.diferencias.map(({ campo, antes, despues }) => `${campo}: ${antes ?? 'sin dato'} → ${despues ?? 'sin dato'}`).join('; ')],
  ['Hecho por', 24, (f) => f.autor], ['Latitud', 12, (f) => f.latitude], ['Longitud', 12, (f) => f.longitude], ['Precisión (m)', 13, (f) => f.precisionM],
  ['Distancia al punto (m)', 20, (f) => f.distanciaM], ['IP', 16, (f) => f.ip], ['Navegador', 40, (f) => f.navegador],
];

export const excelDeAuditoria = (filas: Fila[]): Promise<Buffer> => libroExcel('Auditoría', COLUMNAS, filas);
