import type { Foto } from '../../cartera/tipos/cliente';

export const TIPOS_FOTO: { tipo: Foto['tipo']; nombre: string; ayuda: string }[] = [
  { tipo: 'FACHADA', nombre: 'Fachada del negocio', ayuda: 'El frente completo, con su letrero' },
  { tipo: 'ACCESO', nombre: 'Ingreso de mercadería', ayuda: 'La puerta por donde se descarga' },
  { tipo: 'REFERENCIA', nombre: 'Referencia exterior', ayuda: 'La calle o algo que ayude a llegar' },
  { tipo: 'OTRA', nombre: 'Fotografía adicional', ayuda: 'Cualquier otro detalle útil' },
];
export const nombreFoto = (tipo: Foto['tipo']): string => TIPOS_FOTO.find((uno) => uno.tipo === tipo)?.nombre ?? 'Interior';

/** Qué se puede agregar todavía: de cada una va una sola foto, menos la adicional, que admite varias. */
export const porAgregar = (fotos: Pick<Foto, 'tipo'>[]) => TIPOS_FOTO.filter(({ tipo }) => tipo === 'OTRA' || !fotos.some((foto) => foto.tipo === tipo));
