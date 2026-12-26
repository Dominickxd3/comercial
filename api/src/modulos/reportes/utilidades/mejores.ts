interface Avance { clientes: number; completos: number; nombre: string }

/** Primero quien completó la mayor parte de su cartera; si empatan, quien completó más clientes. */
export const mejores = <T extends Avance>(vendedores: T[], cuantos: number): T[] => [...vendedores]
  .sort((a, b) => b.completos / b.clientes - a.completos / a.clientes || b.completos - a.completos || a.nombre.localeCompare(b.nombre, 'es')).slice(0, cuantos);
