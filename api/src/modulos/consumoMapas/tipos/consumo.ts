/** Consultas gratis al mes de cada servicio con la facturación activa, según la lista de precios de Google. */
export const GRATIS_AL_MES = { MAPA: 10_000, SUGERENCIAS: 10_000, DETALLE: 10_000, TEXTO: 5_000, CERCANAS: 5_000 } as const;
export type Servicio = keyof typeof GRATIS_AL_MES;
export const SERVICIOS = Object.keys(GRATIS_AL_MES) as Servicio[];

export interface Registro { dia: string; servicio: Servicio; consultas: number; rechazadas: number }
