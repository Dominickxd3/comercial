import { Injectable } from '@nestjs/common';
import sql from 'mssql/msnodesqlv8';

import { DatabaseService } from '../../../baseDatos/database.service';
import type { Persona } from '../../../comun/tipos/persona';
import { alcance } from '../../cartera/utilidades/alcance';
import type { ConsultaMapa, ConsultaRevision } from '../validaciones/revision.validacion';

const POR_PAGINA = 25;
const MAX_MAPA = 5_000;
/** Un punto confirmado cuya última revisión fue una observación ya se corrigió y vuelve a la bandeja. */
const SITUACION = `CASE p.estado WHEN 'VALIDADO' THEN 'APROBADO' WHEN 'OBSERVADO' THEN 'OBSERVADO'
  ELSE CASE WHEN r.operacion = 'OBSERVAR' THEN 'CORREGIDO' ELSE 'PENDIENTE' END END`;

/** Bandeja del supervisor y mapa general: puntos de entrega, siempre dentro del alcance de la persona. */
@Injectable()
export class RevisionSql {
  constructor(private readonly database: DatabaseService) {}

  async bandeja(yo: Persona, { situacion, buscar, cartera, pagina }: ConsultaRevision): Promise<object> {
    const base = `SELECT p.id_punto AS id, p.id_cliente AS clienteId, v.nombre AS cliente, v.codigo, v.cartera, p.nombre AS punto, p.direccion, p.distrito,
        ${SITUACION} AS situacion, p.observacion, p.modificado_utc AS modificado, u.nombre AS persona,
        (SELECT COUNT(*) FROM dbo.Fotos f WHERE f.id_punto = p.id_punto AND f.activo = 1) AS fotos
      FROM dbo.PuntosEntrega p INNER JOIN dbo.vw_ClientesCartera v ON v.id_cliente = p.id_cliente INNER JOIN dbo.Usuarios u ON u.id_usuario = p.modificado_por
      OUTER APPLY (SELECT TOP (1) h.operacion FROM dbo.Historial h WHERE h.id_punto = p.id_punto AND h.operacion IN ('OBSERVAR', 'VALIDAR') ORDER BY h.id_historial DESC) r
      WHERE p.activo = 1 AND p.estado <> 'BORRADOR' AND ${alcance(yo.rol, 'v')} AND (@cartera IS NULL OR v.cod_vendedor = @cartera)
        AND (@buscar IS NULL OR v.nombre COLLATE Latin1_General_CI_AI LIKE @buscar OR v.codigo LIKE @buscar OR v.ruc LIKE @buscar OR u.nombre COLLATE Latin1_General_CI_AI LIKE @buscar)`;
    const { recordsets } = await (await this.database.pool).request().input('yo', sql.Int, yo.id).input('cartera', sql.VarChar(3), cartera)
      .input('buscar', sql.NVarChar(200), buscar && `%${buscar.replace(/[[%_]/g, '[$&]')}%`).input('situacion', sql.VarChar(10), situacion)
      .input('desde', sql.Int, (pagina - 1) * POR_PAGINA).query(`
        SELECT t.situacion, COUNT(*) AS n FROM (${base}) t GROUP BY t.situacion;
        SELECT * FROM (${base}) t WHERE t.situacion = @situacion
        -- Lo que espera decisión va del más antiguo al más nuevo; lo ya decidido, al revés
        ORDER BY CASE WHEN @situacion IN ('PENDIENTE', 'CORREGIDO') THEN t.modificado END, t.modificado DESC, t.id
        OFFSET @desde ROWS FETCH NEXT ${POR_PAGINA} ROWS ONLY;`) as unknown as { recordsets: [{ situacion: string; n: number }[], object[]] };
    const conteos: Record<string, number> = { PENDIENTE: 0, CORREGIDO: 0, OBSERVADO: 0, APROBADO: 0 };
    for (const fila of recordsets[0]) conteos[fila.situacion] = fila.n;
    return { conteos, total: conteos[situacion], filas: recordsets[1] };
  }

  async mapa(yo: Persona, { cartera, tipo }: ConsultaMapa): Promise<object> {
    const { recordset } = await (await this.database.pool).request().input('yo', sql.Int, yo.id).input('cartera', sql.VarChar(3), cartera)
      .input('tipo', sql.VarChar(14), tipo).query<object>(`
        SELECT TOP (${MAX_MAPA}) p.id_punto AS id, p.id_cliente AS clienteId, v.nombre AS cliente, p.nombre AS punto, v.tipo, v.cartera, p.direccion, p.estado,
          p.latitud AS latitude, p.longitud AS longitude
        FROM dbo.PuntosEntrega p INNER JOIN dbo.vw_ClientesCartera v ON v.id_cliente = p.id_cliente
        WHERE p.activo = 1 AND p.latitud IS NOT NULL AND p.estado IN ('CONFIRMADO', 'VALIDADO') AND ${alcance(yo.rol, 'v')}
          AND (@cartera IS NULL OR v.cod_vendedor = @cartera) AND (@tipo IS NULL OR v.tipo = @tipo)
        ORDER BY p.modificado_utc DESC;`);
    return { puntos: recordset };
  }
}
