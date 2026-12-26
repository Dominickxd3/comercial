import { type Columna, fechaLima, libroExcel } from '../../../comun/excel/libro';
import type { FilaExcel } from '../tipos/cartera';

const TIPO: Record<string, string> = { DIRECTO: 'Directo', TERCERO: 'Tercero', PRINCIPAL: 'Principal', OTRO: 'Otro', SIN_CLASIFICAR: 'Sin clasificar' };
const falta = (pendiente: boolean): string => (pendiente ? 'Sin registrar' : 'Registrado');
/** 11 dígitos es RUC y 8 es DNI. El símbolo final (= * / - . +) es del ERP: separa los registros de un mismo documento. */
const tipoDocumento = (valor: string | null): string => {
  const digitos = /^(\d+)\D*$/.exec(valor?.trim() ?? '')?.[1]?.length;
  return digitos === 11 ? 'RUC' : digitos === 8 ? 'DNI' : valor?.trim() ? 'Otro' : '';
};

/** No incluye teléfonos, correos ni el código interno del cliente. */
const COLUMNAS: Columna<FilaExcel>[] = [
  ['Cliente', 48, (f) => f.nombre], ['Documento', 12, (f) => tipoDocumento(f.documento)], ['Número', 15, (f) => f.documento?.trim() ?? null], ['Clasificación', 15, (f) => TIPO[f.tipo] ?? f.tipo],
  ['Principal', 36, (f) => f.principal], ['Cartera', 30, (f) => f.cartera], ['Supervisor', 28, (f) => f.supervisor],
  ['Ubicación', 12, (f) => falta(f.sinPunto)], ['Fotos', 12, (f) => falta(f.sinFoto)], ['Contacto', 12, (f) => falta(f.sinContacto)],
  ['Registro', 12, (f) => (f.completo ? 'Completo' : 'Pendiente')], ['Último cambio', 18, (f) => (f.ultimoCambio ? fechaLima(f.ultimoCambio) : 'Sin actividad')],
];

export const excelDeClientes = (filas: FilaExcel[]): Promise<Buffer> => libroExcel('Clientes', COLUMNAS, filas);
