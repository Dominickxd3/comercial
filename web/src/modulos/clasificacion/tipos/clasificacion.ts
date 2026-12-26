import type { Tipo } from '../../cartera/tipos/cliente';

export interface ClienteBreve { id: number; nombre: string; cartera: string | null }
export interface DatosClasificacion {
  tipo: Tipo; portal: boolean; principal: ClienteBreve | null;
  /** Los que la persona alcanza; `totalTerceros` cuenta todos. */
  terceros: ClienteBreve[]; totalTerceros: number;
}
