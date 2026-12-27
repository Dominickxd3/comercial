import type { Cartera, Vendedor } from '../servicios/tipos';

export type EstadoAvance = 'SIN_ACCESO' | 'SIN_EMPEZAR' | 'EN_PROCESO' | 'AL_DIA';
export interface AvanceVendedor {
  cuenta: string; nombre: string; cargo: string | null; acceso: boolean; carteras: number; clientes: number; conPunto: number; conFoto: number; cumplen: number; registrados: number;
  porcentaje: number; estado: EstadoAvance;
}

/** Cuántos clientes de cada vendedor ya tienen dirección y foto. Primero quien más avanzó. */
export function avanceDe(vendedores: Vendedor[], carteras: Cartera[]): AvanceVendedor[] {
  return vendedores.map(({ cuenta, nombre, cargo, acceso, carteras: codigos, registrados }): AvanceVendedor => {
    const suyas = carteras.filter(({ codigo }) => codigos.includes(codigo));
    const suma = (campo: 'clientes' | 'conPunto' | 'conFoto' | 'cumplen') => suyas.reduce((total, cartera) => total + cartera[campo], 0);
    const [clientes, conPunto, conFoto, cumplen] = [suma('clientes'), suma('conPunto'), suma('conFoto'), suma('cumplen')];
    const estado = clientes > 0 && cumplen === clientes ? 'AL_DIA' : conPunto > 0 ? 'EN_PROCESO' : acceso ? 'SIN_EMPEZAR' : 'SIN_ACCESO';
    return { cuenta, nombre, cargo, acceso, carteras: suyas.length, clientes, conPunto, conFoto, cumplen, registrados, porcentaje: clientes ? Math.floor((cumplen / clientes) * 100) : 0, estado };
  }).sort((a, b) => b.porcentaje - a.porcentaje || b.cumplen - a.cumplen || b.registrados - a.registrados || a.nombre.localeCompare(b.nombre, 'es'));
}

/** De todo el equipo, contando una sola vez cada cartera compartida. */
export function avanceGeneral(vendedores: Pick<Vendedor, 'carteras'>[], carteras: Pick<Cartera, 'codigo' | 'clientes' | 'cumplen'>[]): { clientes: number; cumplen: number } {
  const codigos = new Set(vendedores.flatMap((vendedor) => vendedor.carteras));
  const suyas = carteras.filter(({ codigo }) => codigos.has(codigo));
  const suma = (campo: 'clientes' | 'cumplen') => suyas.reduce((total, cartera) => total + cartera[campo], 0);
  return { clientes: suma('clientes'), cumplen: suma('cumplen') };
}
