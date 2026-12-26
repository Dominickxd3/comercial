import type { Persona } from '../../../comun/tipos/persona';
import type { Registro } from '../../auditoria/tipos/registro';
import type { TipoCliente } from '../../cartera/tipos/cartera';

export interface ClienteBreve { id: number; nombre: string; cartera: string | null }
export interface Clasificacion {
  tipo: TipoCliente | 'OTRO' | 'SIN_CLASIFICAR';
  /** false = viene del ERP y nadie la cambió en el portal. */
  portal: boolean;
  principal: ClienteBreve | null;
  /** Los terceros que alcanza la persona; `totalTerceros` cuenta todos. */
  terceros: ClienteBreve[];
  totalTerceros: number;
}
export interface Cambio { tipo: TipoCliente; principalId: number | null }

export abstract class ClasificacionRepositorio {
  abstract de(yo: Persona, clienteId: number): Promise<Clasificacion>;
  /** Clientes principales que alcanza la persona. */
  abstract principales(yo: Persona, texto: string): Promise<ClienteBreve[]>;
  abstract guardar(cambio: Cambio, registro: Registro): Promise<void>;
}
