export type Nivel = 'info' | 'success' | 'warn' | 'error';

/** Fila de Historial o de Auditoria recién escrita, o clientes que cambiaron en el ERP (`detalle` = cuántos y su cartera). */
export interface FilaNovedad {
  origen: 'CLIENTE' | 'ACCESO' | 'ERP';
  id: string; fecha: Date; accion: string; sobre: string | null; autorId: number | null; persona: string | null;
  clienteId: number | null; cliente: string | null; cartera: string | null; detalle: string | null;
}

/** Lo que recibe la web. No lleva coordenadas, IP ni datos de contacto. */
export interface Novedad {
  id: string; fecha: Date; nivel: Nivel; titulo: string; texto: string; clienteId: number | null;
  /** Qué pasó y sobre quién: con eso la web sabe a qué pantalla llevar. */
  accion: string; persona: string | null;
  /** La hizo la misma persona que la recibe: refresca la pantalla, pero no suena. */
  propia: boolean;
  /** false = solo queda en la campana. */
  alerta: boolean;
}
export interface Presente { nombre: string; rol: string; desde: Date }
/** Clientes con una dirección por aprobar y desde cuándo espera la más antigua. */
export interface Espera { clientes: number; desde: Date | null }
export interface Marcas { historial: number; auditoria: number; erp: number }

export abstract class NovedadesRepositorio {
  abstract marcas(): Promise<Marcas>;
  /** Todo lo escrito después de las marcas, del más antiguo al más nuevo. */
  abstract desde(marcas: Marcas): Promise<FilaNovedad[]>;
  /** Carteras vigentes de cada una de estas personas. */
  abstract carteras(usuarios: number[]): Promise<Map<number, Set<string>>>;
  abstract recientes(yo: { id: number; rol: string }): Promise<FilaNovedad[]>;
  /** Clientes que la persona empezó a registrar y no terminó. */
  abstract incompletos(yo: { id: number; rol: string }): Promise<number>;
  abstract espera(yo: { id: number; rol: string }): Promise<Espera>;
}
