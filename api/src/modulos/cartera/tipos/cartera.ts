import type { OrigenPeticion, Persona } from '../../../comun/tipos/persona';

export const FILTROS = ['todos', 'pendientes', 'nuevos', 'sin_punto', 'sin_foto', 'sin_contacto', 'observados', 'sin_clasificar', 'sin_principal', 'por_validar', 'sin_actividad', 'incompletos', 'duplicados', 'completos'] as const;
export type FiltroCartera = typeof FILTROS[number];
export const TIPOS = ['DIRECTO', 'TERCERO', 'PRINCIPAL'] as const;
export type TipoCliente = typeof TIPOS[number];
/** Valor de `cartera` para los clientes que el ERP no asignó a ninguna. */
export const SIN_CARTERA = 'sin';
/** `cartera`: código del ERP, SIN_CARTERA, o null para todas las que alcanza la persona. */
export interface Acotado {
  cartera: string | null; tipo: TipoCliente | null; supervisor: string | null;
  /** Cuenta de un vendedor: los clientes de todas sus carteras. */
  vendedor: string | null;
  /** Id del cliente principal: solo sus terceros. */
  principal: number | null;
}
export interface ConsultaCartera extends Acotado { texto: string; filtro: FiltroCartera; pagina: number }

export interface FilaExcel {
  codigo: string; nombre: string; ruc: string | null; tipo: string; principal: string | null; cartera: string | null; supervisor: string | null;
  puntos: number; fotos: number; contactos: number; sinPunto: boolean; sinFoto: boolean; sinContacto: boolean; completo: boolean; ultimoCambio: Date | null;
}

export abstract class CarteraRepositorio {
  abstract listar(yo: Persona, consulta: ConsultaCartera): Promise<{ total: number; clientes: object[] }>;
  abstract resumen(yo: Persona, acotado: Acotado): Promise<object>;
  /** Carteras que alcanza la persona y tienen clientes vigentes. */
  abstract carteras(yo: Persona): Promise<object[]>;
  abstract supervisores(yo: Persona): Promise<{ codigo: string; nombre: string }[]>;
  /** Los mismos clientes de la lista, sin paginar, y lo deja anotado en la auditoría. */
  abstract exportar(yo: Persona, consulta: ConsultaCartera, origen: OrigenPeticion): Promise<FilaExcel[]>;
  /** Ficha del cliente, o null si no existe o no está en el alcance de la persona. */
  abstract cliente(yo: Persona, clienteId: number): Promise<object | null>;
}
