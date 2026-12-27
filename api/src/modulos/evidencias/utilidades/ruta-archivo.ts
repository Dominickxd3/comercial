const FECHA = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit' });
const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Setiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const NOMBRE_FOTO: Record<string, string> = { CLIENTE: 'Foto del cliente', FACHADA: 'Fachada del negocio', ACCESO: 'Ingreso de mercadería', REFERENCIA: 'Referencia exterior', INTERIOR: 'Interior', OTRA: 'Fotografía adicional' };
/** Nombres que Windows no deja usar. */
const RESERVADO = /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i;
/** Deja sitio para el resto de la ruta: el Explorador no abre las de más de 260 caracteres. */
const MAX_NOMBRE = 80;

/** El nombre de un cliente como carpeta de Windows. Nunca sale de su sitio: sin barras ni puntos al final. */
export function nombreCarpeta(nombre: string): string {
  // eslint-disable-next-line no-control-regex
  const limpio = nombre.replace(/[<>:"/\\|?*\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, MAX_NOMBRE).replace(/[. ]+$/, '');
  if (!limpio) return 'SIN NOMBRE';
  return RESERVADO.test(limpio) ? `_${limpio}` : limpio;
}

/** 2026 / 12 Diciembre / 26, con la fecha del Perú. */
export function carpetaDia(fecha: Date): string[] {
  const [anio, mes, dia] = FECHA.format(fecha).split('-') as [string, string, string];
  return [anio, `${mes} ${MESES[Number(mes) - 1]}`, dia];
}

/** «Fachada del negocio 0305e82c3301.webp»: el final del id evita que una foto pise a otra. */
export const archivoFoto = ({ id, tipo }: { id: string; tipo: string }): string => `${NOMBRE_FOTO[tipo] ?? 'Fotografía'} ${id.toLowerCase().slice(-12)}.webp`;
