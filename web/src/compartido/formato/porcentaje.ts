/** Con dos decimales, para ver el avance cuando todavía es chico. Nunca redondea a favor. */
export function porcentajeExacto(parte: number, total: number): string {
  if (!total || !parte) return '0 %';
  const valor = Math.floor((parte / total) * 10_000) / 100;
  return valor < 0.01 ? '< 0.01 %' : `${valor.toLocaleString('es-PE', { maximumFractionDigits: 2 })} %`;
}
