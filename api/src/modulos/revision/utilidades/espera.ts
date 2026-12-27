/** La espera corre desde que se confirmó (o se corrigió), no desde el último retoque. Para una consulta con `PuntosEntrega p`. */
export const ULTIMA_CONFIRMACION = `OUTER APPLY (SELECT MAX(k.fecha_utc) AS fecha FROM dbo.Historial k WHERE k.id_punto = p.id_punto AND k.operacion = 'CONFIRMAR') e`;
export const ESPERA_DESDE = 'ISNULL(e.fecha, p.modificado_utc)';
