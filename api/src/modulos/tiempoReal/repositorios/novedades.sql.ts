import { Injectable } from '@nestjs/common';
import sql from 'mssql/msnodesqlv8';

import { DatabaseService } from '../../../baseDatos/database.service';
import type { Rol } from '../../../comun/tipos/persona';
import { ESPERA_DESDE, ULTIMA_CONFIRMACION } from '../../revision/utilidades/espera';
import { alcance } from '../../cartera/utilidades/alcance';
import { type Espera, type FilaNovedad, type Marcas, NovedadesRepositorio } from '../tipos/novedad';

const CLIENTES = `'CLIENTE' AS origen, CAST(h.id_historial AS varchar(20)) AS id, h.fecha_utc AS fecha, h.operacion AS accion,
  CASE WHEN h.id_foto IS NOT NULL THEN 'FOTO' WHEN h.id_contacto IS NOT NULL THEN 'CONTACTO' WHEN h.id_punto IS NOT NULL THEN 'PUNTO' ELSE 'CLASIFICACION' END AS sobre,
  h.id_usuario AS autorId, u.nombre AS persona, h.id_cliente AS clienteId, c.nombre AS cliente, c.cod_vendedor AS cartera, h.motivo AS detalle
  FROM dbo.Historial h INNER JOIN dbo.Usuarios u ON u.id_usuario = h.id_usuario INNER JOIN dbo.ClientesERP c ON c.id_cliente = h.id_cliente`;
/** El autor es quien hizo el cambio (`realizado_por`); en un ingreso o una salida, la misma persona. */
const ACCESOS = `'ACCESO' AS origen, CAST(a.id_auditoria AS varchar(20)) AS id, a.fecha_utc AS fecha, a.accion, NULL AS sobre,
  CASE WHEN a.realizado_por IS NULL THEN a.id_usuario ELSE (SELECT q.id_usuario FROM dbo.Usuarios q WHERE q.cuenta = a.realizado_por) END AS autorId, COALESCE(u.nombre, a.cuenta) AS persona, NULL AS clienteId, NULL AS cliente, NULL AS cartera, a.detalle
  FROM dbo.Auditoria a LEFT JOIN dbo.Usuarios u ON u.id_usuario = a.id_usuario`;

/** Los que entraron, volvieron o salieron juntos de una cartera son un solo aviso. Los cambios de cartera guardan el código en `valor_nuevo`. */
const ACCION_ERP = "CASE x.tipo WHEN 'RETIRADO' THEN 'INACTIVADOS' WHEN 'REACTIVADO' THEN 'REACTIVADOS' ELSE 'ASIGNADOS' END";
const ERP = (donde: string): string => `'ERP' AS origen, CAST(MAX(x.id_cambio) AS varchar(20)) AS id, MAX(x.fecha_utc) AS fecha, ${ACCION_ERP} AS accion, NULL AS sobre,
  NULL AS autorId, NULL AS persona, CASE WHEN COUNT(*) = 1 THEN MAX(x.id_cliente) END AS clienteId, CASE WHEN COUNT(*) = 1 THEN MAX(c.nombre) END AS cliente,
  c.cod_vendedor AS cartera, CAST(COUNT(*) AS nvarchar(10)) + N'|' + ISNULL(MAX(k.nombre), N'Sin cartera') AS detalle
  FROM dbo.ClienteCambiosERP x INNER JOIN dbo.ClientesERP c ON c.id_cliente = x.id_cliente LEFT JOIN dbo.CarterasERP k ON k.cod_cartera = c.cod_vendedor
  WHERE (x.tipo = 'RETIRADO' OR (x.tipo IN ('NUEVO', 'CARTERA', 'REACTIVADO') AND c.activo = 1 AND k.cod_cartera IS NOT NULL)) AND ${donde} GROUP BY x.id_sincronizacion, c.cod_vendedor, ${ACCION_ERP}`;

@Injectable()
export class NovedadesSql extends NovedadesRepositorio {
  constructor(private readonly database: DatabaseService) { super(); }

  async marcas(): Promise<Marcas> {
    const { recordset: [fila] } = await (await this.peticion()).query<{ historial: string; auditoria: string; erp: string }>(`
      SELECT ISNULL((SELECT MAX(id_historial) FROM dbo.Historial), 0) AS historial, ISNULL((SELECT MAX(id_auditoria) FROM dbo.Auditoria), 0) AS auditoria,
        ISNULL((SELECT MAX(id_cambio) FROM dbo.ClienteCambiosERP), 0) AS erp;`);
    return { historial: Number(fila?.historial ?? 0), auditoria: Number(fila?.auditoria ?? 0), erp: Number(fila?.erp ?? 0) };
  }

  async desde({ historial, auditoria, erp }: Marcas): Promise<FilaNovedad[]> {
    return (await (await this.peticion()).input('h', sql.BigInt, historial).input('a', sql.BigInt, auditoria).input('e', sql.BigInt, erp).query<FilaNovedad>(`
      SELECT * FROM (SELECT TOP (200) ${CLIENTES} WHERE h.id_historial > @h ORDER BY h.id_historial) x
      UNION ALL SELECT * FROM (SELECT TOP (200) ${ACCESOS} WHERE a.id_auditoria > @a ORDER BY a.id_auditoria) y
      UNION ALL SELECT * FROM (SELECT ${ERP('x.id_cambio > @e')}) z ORDER BY fecha;`)).recordset;
  }

  async carteras(usuarios: number[]): Promise<Map<number, Set<string>>> {
    const mapa = new Map<number, Set<string>>();
    if (usuarios.length === 0) return mapa;
    const { recordset } = await (await this.peticion()).query<{ usuario: number; cartera: string }>(`
      SELECT id_usuario AS usuario, cod_cartera AS cartera FROM dbo.UsuarioCarteras
      WHERE hasta_utc IS NULL AND id_usuario IN (${usuarios.map(Number).join(', ')});`);
    for (const { usuario, cartera } of recordset) mapa.set(usuario, (mapa.get(usuario) ?? new Set()).add(cartera));
    return mapa;
  }

  async recientes(yo: { id: number; rol: Rol }): Promise<FilaNovedad[]> {
    const accesos = yo.rol === 'ADMIN' ? `UNION ALL SELECT * FROM (SELECT TOP (30) ${ACCESOS} ORDER BY a.id_auditoria DESC) y` : '';
    // Con carteras propias se parte de sus clientes: recorrer el historial de todos hasta juntar 30 suyos es mucho más lento
    const mios = alcance(yo.rol, 'c') === '1 = 1' ? '1 = 1' : `h.id_historial IN (SELECT TOP (30) m.id_historial FROM dbo.UsuarioCarteras uc
      INNER JOIN dbo.ClientesERP d ON d.cod_vendedor = uc.cod_cartera INNER JOIN dbo.Historial m ON m.id_cliente = d.id_cliente
      WHERE uc.id_usuario = @yo AND uc.hasta_utc IS NULL ORDER BY m.id_historial DESC)`;
    return (await (await this.peticion()).input('yo', sql.Int, yo.id).query<FilaNovedad>(`
      SELECT TOP (30) * FROM (SELECT * FROM (SELECT TOP (30) ${CLIENTES} WHERE ${mios} ORDER BY h.id_historial DESC) x ${accesos}
        UNION ALL SELECT * FROM (SELECT TOP (10) ${ERP(`x.fecha_utc >= DATEADD(day, -7, sysutcdatetime()) AND ${alcance(yo.rol, 'c')}`)} ORDER BY MAX(x.id_cambio) DESC) z) t
      ORDER BY fecha DESC;`)).recordset;
  }

  async incompletos(yo: { id: number; rol: Rol }): Promise<number> {
    return (await (await this.peticion()).input('yo', sql.Int, yo.id).query<{ n: number }>(`
      SELECT COUNT(*) AS n FROM dbo.vw_ClientesCartera v WHERE v.completo = 0 AND v.ultimo_cambio_utc IS NOT NULL AND ${alcance(yo.rol, 'v')};`)).recordset[0]?.n ?? 0;
  }

  async espera(yo: { id: number; rol: Rol }): Promise<Espera> {
    return (await (await this.peticion()).input('yo', sql.Int, yo.id).query<Espera>(`
      SELECT COUNT(DISTINCT p.id_cliente) AS clientes, MIN(${ESPERA_DESDE}) AS desde
      FROM dbo.PuntosEntrega p INNER JOIN dbo.ClientesERP c ON c.id_cliente = p.id_cliente AND c.activo = 1 ${ULTIMA_CONFIRMACION}
      WHERE p.activo = 1 AND p.estado = 'CONFIRMADO' AND ${alcance(yo.rol, 'c')};`)).recordset[0] ?? { clientes: 0, desde: null };
  }

  private async peticion(): Promise<sql.Request> { return (await this.database.pool).request(); }
}
