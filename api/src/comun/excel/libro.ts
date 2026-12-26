import writeXlsxFile from 'write-excel-file/node';

export type Celda = string | number | null;
export type Columna<T> = [titulo: string, ancho: number, valor: (fila: T) => Celda];

const FECHA = new Intl.DateTimeFormat('es-PE', { timeZone: 'America/Lima', dateStyle: 'short', timeStyle: 'medium' });
export const fechaLima = (fecha: Date): string => FECHA.format(fecha);
export const TIPO_XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/** Todo va como texto o número: un nombre que empiece con «=» nunca se ejecuta como fórmula. */
export function libroExcel<T>(sheet: string, columnas: Columna<T>[], filas: T[]): Promise<Buffer> {
  return writeXlsxFile([
    columnas.map(([value]) => ({ value, type: String, fontWeight: 'bold' as const })),
    ...filas.map((fila) => columnas.map(([, , valor]) => {
      const value = valor(fila);
      return value === null || value === '' ? null : typeof value === 'number' ? { value, type: Number } : { value, type: String };
    })),
  ], { sheet, columns: columnas.map(([, width]) => ({ width })), stickyRowsCount: 1 }).toBuffer();
}
