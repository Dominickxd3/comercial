import type { Cliente, ClienteLista, Contacto, Foto, Punto } from '../../modulos/cartera/tipos/cliente';

type ConCliente<T> = T & { clienteId: number };
export interface Paquete {
  clientes: (Cliente & ClienteLista & { carteraCodigo: string | null })[];
  puntos: ConCliente<Punto>[]; contactos: ConCliente<Contacto>[]; fotos: ConCliente<Foto>[];
}
type Uno = Paquete['clientes'][number];

const POR_PAGINA = 50;
const FILTRO: Record<string, (cliente: Uno) => boolean> = {
  pendientes: (c) => !c.completo, completos: (c) => c.completo, nuevos: (c) => c.nuevo, observados: (c) => c.observado, sin_punto: (c) => c.sinPunto, sin_foto: (c) => c.sinFoto,
  sin_contacto: (c) => c.sinContacto, sin_clasificar: (c) => c.tipo === 'SIN_CLASIFICAR', sin_principal: (c) => c.sinPrincipal, sin_actividad: (c) => c.ultimoCambio === null,
  incompletos: (c) => !c.completo && c.ultimoCambio !== null,
};
const simple = (texto: string): string => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Responde como la API, con la cartera descargada. null = eso no se puede ver sin conexión. */
export function dePaquete({ clientes, puntos, contactos, fotos }: Paquete, ruta: string): unknown {
  const ficha = /^\/clientes\/(\d+)(?:\/(\w+))?(?:\?|$)/.exec(ruta);
  if (ficha) {
    const id = Number(ficha[1]);
    const cliente = clientes.find((uno) => uno.id === id);
    if (!cliente) return null;
    const suyos = <T extends { clienteId: number }>(lista: T[]) => lista.filter(({ clienteId }) => clienteId === id);
    switch (ficha[2]) {
      case undefined: return cliente;
      case 'puntos': return { puntos: suyos(puntos) };
      case 'contactos': return { contactos: suyos(contactos) };
      case 'fotos': return { fotos: suyos(fotos) };
      default: return null;
    }
  }
  if (!ruta.startsWith('/clientes?')) return null;
  const pedido = new URLSearchParams(ruta.slice(ruta.indexOf('?')));
  const [cartera, tipo, filtro] = [pedido.get('cartera'), pedido.get('tipo'), FILTRO[pedido.get('filtro') ?? '']];
  const palabras = simple(pedido.get('q') ?? '').match(/\d{6,}[=*/.+-](?=\s|$)|[\p{L}\p{N}]+/gu) ?? [];
  const elegidos = clientes.filter((c) => (!cartera || (c.carteraCodigo ?? 'sin') === cartera) && (!tipo || c.tipo === tipo) && (!filtro || filtro(c))
    && palabras.every((palabra) => simple(`${c.nombre} ${c.documento ?? ''}`).includes(palabra)));
  const desde = (Math.max(1, Number(pedido.get('pagina')) || 1) - 1) * POR_PAGINA;
  return { total: elegidos.length, clientes: elegidos.slice(desde, desde + POR_PAGINA) };
}
