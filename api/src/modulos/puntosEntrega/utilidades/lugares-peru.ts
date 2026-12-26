import lugares from '../datos/lugares-peru.json';

const PERU: Record<string, Record<string, string[]>> = lugares;
interface Lugar { departamento: string | null; provincia: string | null; distrito: string | null }

/** Qué está mal en el lugar elegido; null = existe en el Perú, o está incompleto y se terminará después. */
export function problemaLugar({ departamento, provincia, distrito }: Lugar): string | null {
  if (!departamento) return provincia || distrito ? 'Elige el departamento.' : null;
  const provincias = Object.hasOwn(PERU, departamento) ? PERU[departamento]! : null;
  if (!provincias) return `«${departamento}» no es un departamento del Perú. Elígelo de la lista.`;
  if (!provincia) return distrito ? 'Elige la provincia.' : null;
  const distritos = Object.hasOwn(provincias, provincia) ? provincias[provincia]! : null;
  if (!distritos) return `«${provincia}» no es una provincia de ${departamento}. Elígela de la lista.`;
  return !distrito || distritos.includes(distrito) ? null : `«${distrito}» no es un distrito de ${provincia}. Elígelo de la lista.`;
}
