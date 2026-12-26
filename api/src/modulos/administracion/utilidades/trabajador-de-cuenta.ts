const palabras = (nombre: string): Set<string> =>
  new Set(nombre.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase().split(/[^A-Z]+/).filter((palabra) => palabra.length > 2));

/**
 * Trabajador vigente al que pertenece una cuenta del ERP, que no los enlaza: se comparan los nombres sin tildes ni orden.
 * Tienen que coincidir tres palabras (o las dos, si la cuenta solo tiene dos). Null si no hay ninguno o si hay más de uno
 * igual de parecido: ante la duda no se enlaza.
 */
export function trabajadorDe<T extends { nombre: string }>(cuenta: string, trabajadores: T[]): T | null {
  const suyas = palabras(cuenta);
  const minimo = Math.max(2, Math.min(3, suyas.size));
  let mejor: T | null = null;
  let puntos = minimo - 1;
  let empate = false;
  for (const trabajador of trabajadores) {
    const iguales = [...palabras(trabajador.nombre)].filter((palabra) => suyas.has(palabra)).length;
    if (iguales > puntos) { mejor = trabajador; puntos = iguales; empate = false; } else if (iguales === puntos && mejor) empate = true;
  }
  return empate ? null : mejor;
}
