import type { Foto } from '../../cartera/tipos/cliente';

export const TIPOS_FOTO: { tipo: Foto['tipo']; nombre: string; ayuda: string }[] = [
  { tipo: 'CLIENTE', nombre: 'Foto del cliente', ayuda: 'La persona que atiende o recibe el pedido' },
  { tipo: 'FACHADA', nombre: 'Fachada del negocio', ayuda: 'El frente completo, con su letrero' },
  { tipo: 'ACCESO', nombre: 'Ingreso de mercadería', ayuda: 'La puerta por donde se descarga' },
  { tipo: 'REFERENCIA', nombre: 'Referencia exterior', ayuda: 'La calle o algo que ayude a llegar' },
  { tipo: 'OTRA', nombre: 'Fotografía adicional', ayuda: 'Cualquier otro detalle útil' },
];
export const nombreFoto = (tipo: Foto['tipo']): string => TIPOS_FOTO.find((uno) => uno.tipo === tipo)?.nombre ?? 'Interior';

/** Qué se puede agregar todavía: de cada una va una sola foto, menos la adicional, que admite varias. */
export const porAgregar = (fotos: Pick<Foto, 'tipo'>[]) => TIPOS_FOTO.filter(({ tipo }) => tipo === 'OTRA' || !fotos.some((foto) => foto.tipo === tipo));

/** El mismo límite que comprueba la API. */
export const MAX_FOTOS = 12;

type Tipo = Foto['tipo'];
/** Qué foto le toca a cada recuadro abierto y cuáles puede elegir: dos recuadros no piden la misma, salvo la adicional. `null` = la persona no eligió. */
export function repartir(fotos: Pick<Foto, 'tipo'>[], elegidos: (Tipo | null)[]) {
  const libres = porAgregar(fotos);
  const usados: (Tipo | null)[] = elegidos.map((tipo, i) => (tipo && libres.some((uno) => uno.tipo === tipo) && (tipo === 'OTRA' || elegidos.indexOf(tipo) === i) ? tipo : null));
  usados.forEach((tipo, i) => { usados[i] = tipo ?? libres.find((uno) => uno.tipo === 'OTRA' || !usados.includes(uno.tipo))!.tipo; });
  return usados.map((tipo, i) => ({ actual: libres.find((uno) => uno.tipo === tipo)!, opciones: libres.filter((uno) => uno.tipo === 'OTRA' || uno.tipo === tipo || !usados.some((otro, j) => j !== i && otro === uno.tipo)) }));
}
