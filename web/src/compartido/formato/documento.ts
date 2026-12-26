/**
 * Documento tal como está en el ERP: 11 dígitos es RUC, 8 es DNI. El símbolo final (= * / - . +) se muestra siempre: separa los
 * registros que un mismo documento tiene en distintas carteras. Vacío o puros ceros no es un documento.
 */
export function documento(valor: string | null | undefined): string | null {
  const numero = (valor ?? '').trim();
  if (!/[1-9A-Za-z]/.test(numero)) return null;
  const digitos = /^(\d+)\D*$/.exec(numero)?.[1]?.length;
  return `${digitos === 11 ? 'RUC' : digitos === 8 ? 'DNI' : 'Documento'} ${numero}`;
}
