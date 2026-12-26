import { type Columna, fechaLima, libroExcel } from '../../../comun/excel/libro';
import type { FilaExcel } from '../tipos/cartera';

const TIPO: Record<string, string> = { DIRECTO: 'Directo', TERCERO: 'Tercero', PRINCIPAL: 'Principal', OTRO: 'Otro', SIN_CLASIFICAR: 'Sin clasificar' };
const falta = (pendiente: boolean): string => (pendiente ? 'Sin registrar' : 'Registrado');

/** No incluye teléfonos ni correos. */
const COLUMNAS: Columna<FilaExcel>[] = [
  ['Código', 12, (f) => f.codigo], ['Cliente', 48, (f) => f.nombre], ['RUC o DNI', 15, (f) => f.ruc], ['Clasificación', 15, (f) => TIPO[f.tipo] ?? f.tipo],
  ['Principal', 36, (f) => f.principal], ['Cartera', 30, (f) => f.cartera], ['Supervisor', 28, (f) => f.supervisor],
  ['Ubicación', 12, (f) => falta(f.sinPunto)], ['Fotos', 12, (f) => falta(f.sinFoto)], ['Contacto', 12, (f) => falta(f.sinContacto)],
  ['Registro', 12, (f) => (f.completo ? 'Completo' : 'Pendiente')], ['Último cambio', 18, (f) => (f.ultimoCambio ? fechaLima(f.ultimoCambio) : 'Sin actividad')],
];

export const excelDeClientes = (filas: FilaExcel[]): Promise<Buffer> => libroExcel('Clientes', COLUMNAS, filas);
