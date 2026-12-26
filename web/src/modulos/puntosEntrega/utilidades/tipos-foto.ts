import type { Foto } from '../../cartera/tipos/cliente';

export const CASILLAS: { tipo: Foto['tipo']; nombre: string; ayuda: string }[] = [
  { tipo: 'FACHADA', nombre: 'Fachada del negocio', ayuda: 'El frente completo, con su letrero' },
  { tipo: 'ACCESO', nombre: 'Ingreso de mercadería', ayuda: 'La puerta por donde se descarga' },
  { tipo: 'REFERENCIA', nombre: 'Referencia exterior', ayuda: 'La calle o algo que ayude a llegar' },
  { tipo: 'OTRA', nombre: 'Fotografía adicional', ayuda: 'Cualquier otro detalle útil' },
];
export const nombreFoto = (tipo: Foto['tipo']): string => CASILLAS.find((casilla) => casilla.tipo === tipo)?.nombre ?? 'Interior';
