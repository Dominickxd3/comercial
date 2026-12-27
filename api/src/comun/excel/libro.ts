import writeXlsxFile from 'write-excel-file/node';

export type Celda = string | number | Date | null;
export type Columna<T> = [titulo: string, ancho: number, valor: (fila: T) => Celda];

export const TIPO_XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/** Excel no conoce zonas horarias: se le da la hora de Lima tal como se lee en el reloj. */
const enLima = (fecha: Date): Date => new Date(fecha.getTime() - 5 * 3_600_000);
const BORDE = { bottomBorderStyle: 'thin' as const, bottomBorderColor: '#e4e4e4' };
const BASE = { ...BORDE, alignVertical: 'top' as const };

/** Listo para usar: filtro en cada columna, encabezado y primera columna fijos, fechas y números de verdad para ordenar y sumar.
 *  Lo demás va como texto: un nombre que empiece con «=» nunca se ejecuta como fórmula. */
export function libroExcel<T>(sheet: string, columnas: Columna<T>[], filas: T[]): Promise<Buffer> {
  return writeXlsxFile([
    columnas.map(([value]) => ({ value, type: String, fontWeight: 'bold' as const, backgroundColor: '#f1f1f1', bottomBorderStyle: 'thin' as const, bottomBorderColor: '#202020', alignVertical: 'center' as const, height: 24 })),
    ...filas.map((fila) => columnas.map(([, , valor]) => {
      const value = valor(fila);
      if (value === null || value === '') return null;
      if (value instanceof Date) return { ...BASE, value: enLima(value), type: Date, format: 'dd/mm/yyyy hh:mm', align: 'left' as const };
      return typeof value === 'number' ? { ...BASE, value, type: Number, format: Number.isInteger(value) ? '#,##0' : 'General' } : { ...BASE, value, type: String, wrap: value.length > 60 };
    })),
  ], { sheet, columns: columnas.map(([titulo, ancho]) => ({ width: Math.max(ancho, titulo.length + 5) })), stickyRowsCount: 1, stickyColumnsCount: 1, orientation: 'landscape',
    autoFilter: { from: { row: 1, column: 1 }, to: { row: filas.length + 1, column: columnas.length } } }).toBuffer();
}
