import { useMemo } from 'react';

import { useDatos } from '../../../compartido/api/useDatos';
import type { Cartera, Vendedor } from '../../cartera/tipos/cliente';

export interface VendedorConCarteras extends Vendedor { suyas: Cartera[]; clientes: number }

/** Vendedores con el detalle de sus carteras. Solo para administradores. */
export function useVendedores() {
  const vendedores = useDatos<{ vendedores: Vendedor[] }>('/administracion/vendedores');
  const carteras = useDatos<{ carteras: Cartera[] }>('/carteras');
  const lista = useMemo(() => {
    if (!vendedores.datos || !carteras.datos) return null;
    const todas = carteras.datos.carteras;
    return vendedores.datos.vendedores.map((vendedor): VendedorConCarteras => {
      const codigos = new Set(vendedor.carteras);
      const suyas = todas.filter(({ codigo }) => codigos.has(codigo));
      return { ...vendedor, suyas, clientes: suyas.reduce((suma, { clientes }) => suma + clientes, 0) };
    });
  }, [vendedores.datos, carteras.datos]);
  return {
    lista, carteras: carteras.datos?.carteras ?? [], error: vendedores.error ?? carteras.error,
    recargar: () => { vendedores.recargar(); carteras.recargar(); },
  };
}
