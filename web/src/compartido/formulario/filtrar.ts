/** Un renglón de una lista. `otros`: más nombres con los que se puede encontrar. */
export interface Opcion { value: string; label: string; otros?: string }

const llano = (texto: string | undefined): string => (texto ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** Lo que coincide con lo escrito, sin importar tildes ni mayúsculas; primero lo que empieza así. */
export function filtrar(lista: Opcion[], escrito: string): Opcion[] {
  const buscado = llano(escrito);
  if (!buscado) return lista;
  const orden = ({ label, otros }: Opcion) => {
    const nombre = llano(label);
    return nombre === buscado ? 0 : nombre.startsWith(buscado) ? 1 : nombre.includes(` ${buscado}`) ? 2 : llano(otros).includes(buscado) ? 3 : nombre.includes(buscado) ? 4 : 5;
  };
  return lista.map((opcion) => ({ opcion, puesto: orden(opcion) })).filter(({ puesto }) => puesto < 5).sort((a, b) => a.puesto - b.puesto).map(({ opcion }) => opcion);
}
