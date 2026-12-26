const PARTICULAS = new Set(['de', 'del', 'la', 'las', 'los', 'san', 'santa']);

/** Primer apellido y primer nombre: «Paredes Huamán, Carlos José» → «Paredes, Carlos». «De la Cruz» va completo. Sin coma no se sabe cuál es el apellido y queda igual. */
export function nombreCorto(nombre: string): string {
  const [apellidos = '', nombres = ''] = nombre.split(',').map((parte) => parte.trim());
  if (!apellidos || !nombres) return nombre;
  const palabras = apellidos.split(/\s+/);
  const hasta = palabras.findIndex((palabra) => !PARTICULAS.has(palabra.toLocaleLowerCase('es')));
  return `${palabras.slice(0, hasta < 0 ? palabras.length : hasta + 1).join(' ')}, ${nombres.split(/\s+/)[0]}`;
}

/** Para elegir de una lista: si dos personas quedan iguales, esas se muestran completas. */
export function nombreEntre(nombre: string, todos: { nombre: string }[]): string {
  const corto = nombreCorto(nombre);
  return todos.filter((uno) => nombreCorto(uno.nombre) === corto).length > 1 ? nombre : corto;
}
