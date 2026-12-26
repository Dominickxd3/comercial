import type { Cartera, Vendedor } from '../tipos/cliente';

const simple = (texto: string): string => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Todas las palabras, en cualquier orden, sin importar tildes ni mayúsculas. */
export function contiene(donde: string, texto: string): boolean {
  const base = simple(donde);
  return simple(texto).split(/\s+/).filter(Boolean).every((palabra) => base.includes(palabra));
}

/** Carteras cuyo nombre o código contiene todas las palabras, sin importar tildes ni mayúsculas. */
export function buscarCarteras(carteras: Cartera[], texto: string): Cartera[] {
  return carteras.filter(({ codigo, nombre }) => contiene(`${codigo} ${nombre ?? 'sin cartera'}`, texto));
}

/** Vendedores por nombre, cuenta o cargo, o por una de sus carteras: así se encuentra quién la tiene. */
export function buscarVendedores<T extends Pick<Vendedor, 'cuenta' | 'nombre' | 'cargo'> & { suyas: Cartera[] }>(vendedores: T[], texto: string): T[] {
  return vendedores.filter(({ cuenta, nombre, cargo, suyas }) => contiene(`${cuenta} ${nombre} ${cargo ?? ''}`, texto) || buscarCarteras(suyas, texto).length > 0);
}
