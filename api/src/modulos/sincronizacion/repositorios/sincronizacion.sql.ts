import { Injectable } from '@nestjs/common';
import sql from 'mssql/msnodesqlv8';

import { DatabaseService } from '../../../baseDatos/database.service';

const DIAS = 7;
/** Un mismo cambio en tantos clientes a la vez va en una sola fila, para que no tape a los demás. */
const MASIVO = 5;
const cambios = (tipo: string): string => `(SELECT COUNT(*) FROM dbo.ClienteCambiosERP x WHERE x.id_sincronizacion = s.id_sincronizacion AND x.tipo = '${tipo}')`;
const COLUMNAS = `s.id_sincronizacion AS id, s.inicio_utc AS inicio, s.fin_utc AS fin, s.estado, s.leidos, s.nuevos, s.modificados, s.retirados,
  ${cambios('CARTERA')} AS reasignados, s.error`;

/** Solo lee lo que dejó la copia del ERP: desde aquí no se ejecuta ni se cambia nada. */
@Injectable()
export class SincronizacionSql {
  constructor(private readonly database: DatabaseService) {}

  async estado(): Promise<object> {
    const { recordsets } = await (await this.database.pool).request().input('dias', sql.Int, DIAS).query(`
      SELECT TOP (1) ${COLUMNAS} FROM dbo.Sincronizaciones s ORDER BY s.id_sincronizacion DESC;
      SELECT TOP (1) fin_utc AS fecha, leidos, DATEDIFF(minute, fin_utc, sysutcdatetime()) AS minutos FROM dbo.Sincronizaciones WHERE estado = 'CORRECTA' ORDER BY id_sincronizacion DESC;
      SELECT COUNT(*) AS ejecuciones, ISNULL(SUM(CASE WHEN estado = 'ERROR' THEN 1 ELSE 0 END), 0) AS errores
      FROM dbo.Sincronizaciones WHERE inicio_utc >= DATEADD(day, -@dias, sysutcdatetime());
      SELECT x.tipo, COUNT(*) AS n FROM dbo.ClienteCambiosERP x WHERE x.fecha_utc >= DATEADD(day, -@dias, sysutcdatetime()) GROUP BY x.tipo;
      -- Corre cada 5 minutos: solo interesan las que trajeron algo o fallaron
      SELECT TOP (10) ${COLUMNAS} FROM dbo.Sincronizaciones s WHERE s.estado = 'ERROR' OR s.nuevos > 0 OR s.modificados > 0 OR s.retirados > 0 ORDER BY s.id_sincronizacion DESC;
      SELECT (SELECT COUNT(*) FROM dbo.ClientesERP WHERE activo = 1) AS activos, (SELECT COUNT(*) FROM dbo.ClientesERP WHERE activo = 0) AS inactivos;`) as unknown as { recordsets: object[][] };
    const [[ultima], [correcta], [semana], tipos, ejecuciones, [clientes]] = recordsets;
    return { dias: DIAS, ultima: ultima ?? null, correcta: correcta ?? null, semana, clientes, ejecuciones,
      cambios: Object.fromEntries((tipos as { tipo: string; n: number }[]).map(({ tipo, n }) => [tipo, n])) };
  }

  async cambios(tipo: string | null): Promise<object> {
    const { recordset } = await (await this.database.pool).request().input('tipo', sql.VarChar(15), tipo).input('dias', sql.Int, DIAS).input('masivo', sql.Int, MASIVO).query<object>(`
      WITH x AS (
        SELECT c.*, COUNT(*) OVER (PARTITION BY c.id_sincronizacion, c.tipo) AS juntos, ROW_NUMBER() OVER (PARTITION BY c.id_sincronizacion, c.tipo ORDER BY c.id_cambio DESC) AS puesto
        FROM dbo.ClienteCambiosERP c WHERE c.fecha_utc >= DATEADD(day, -@dias, sysutcdatetime()) AND (@tipo IS NULL OR c.tipo = @tipo))
      SELECT TOP (100) CAST(x.id_cambio AS varchar(20)) AS id, x.fecha_utc AS fecha, x.tipo, x.id_cliente AS clienteId, c.nombre AS cliente, k.nombre AS cartera, c.activo, x.juntos,
        CASE WHEN x.tipo IN ('CARTERA', 'NUEVO', 'SUPERVISOR') THEN COALESCE(a.nombre, x.valor_anterior) ELSE x.valor_anterior END AS antes,
        CASE WHEN x.tipo IN ('CARTERA', 'NUEVO', 'SUPERVISOR') THEN COALESCE(n.nombre, x.valor_nuevo) ELSE x.valor_nuevo END AS despues
      FROM x INNER JOIN dbo.ClientesERP c ON c.id_cliente = x.id_cliente
      LEFT JOIN dbo.CarterasERP k ON k.cod_cartera = c.cod_vendedor
      LEFT JOIN dbo.CarterasERP a ON a.cod_cartera = CASE WHEN LEN(x.valor_anterior) <= 3 THEN x.valor_anterior END
      LEFT JOIN dbo.CarterasERP n ON n.cod_cartera = CASE WHEN LEN(x.valor_nuevo) <= 3 THEN x.valor_nuevo END
      WHERE @tipo IS NOT NULL OR x.juntos < @masivo OR x.puesto = 1 ORDER BY x.id_cambio DESC;`);
    return { cambios: recordset };
  }
}
