import { Injectable } from '@nestjs/common';
import sql from 'mssql/msnodesqlv8';

import { DatabaseService } from '../../../baseDatos/database.service';
import type { Persona } from '../../../comun/tipos/persona';
import { alcance } from '../../cartera/utilidades/alcance';

export interface AvanceEquipo { clientes: number; completos: number }
export interface AvanceVendedor extends AvanceEquipo { cuenta: string; nombre: string }
export interface Movimiento { id: string; fecha: Date; operacion: string; sobre: 'PUNTO' | 'CONTACTO' | 'FOTO' | 'CLASIFICACION'; persona: string; clienteId: number; cliente: string }

/** El equipo de un vistazo, siempre dentro de las carteras que alcanza quien pregunta. */
@Injectable()
export class EquipoSql {
  constructor(private readonly database: DatabaseService) {}

  /**
   * De cada vendedor con acceso, cuántos clientes de sus carteras quedaron completos en el período. Un cliente queda completo
   * el día en que ya tuvo su primera confirmación y su primer contacto; si hoy le falta algo, no cuenta. Una cartera compartida
   * cuenta para todos los que la llevan, y una sola vez en el equipo.
   */
  async avance(yo: Persona, desde: Date, hasta: Date): Promise<{ equipo: AvanceEquipo; vendedores: AvanceVendedor[] }> {
    const { recordsets } = await (await this.database.pool).request().input('yo', sql.Int, yo.id)
      .input('desde', sql.DateTime2(3), desde).input('hasta', sql.DateTime2(3), hasta).query(`
        SET NOCOUNT ON;
        DECLARE @clientes TABLE (id_cliente int PRIMARY KEY, cartera varchar(3) NULL, completo bit NOT NULL);
        INSERT INTO @clientes SELECT v.id_cliente, v.cod_vendedor, v.completo FROM dbo.vw_ClientesCartera v WHERE ${alcance(yo.rol, 'v')};
        UPDATE c SET completo = 0 FROM @clientes c
        CROSS APPLY (SELECT MIN(CASE WHEN h.operacion = 'CONFIRMAR' THEN h.fecha_utc END) AS confirmado,
            MIN(CASE WHEN h.id_contacto IS NOT NULL AND h.operacion = 'CREAR' THEN h.fecha_utc END) AS contacto
          FROM dbo.Historial h WHERE h.id_cliente = c.id_cliente) h
        CROSS APPLY (SELECT MAX(x.fecha) AS fecha FROM (VALUES (h.confirmado), (h.contacto)) x (fecha)) f
        WHERE c.completo = 1 AND (f.fecha IS NULL OR f.fecha < @desde OR f.fecha >= @hasta);
        SELECT COUNT(*) AS clientes, ISNULL(SUM(CAST(completo AS int)), 0) AS completos FROM @clientes;
        SELECT u.cuenta, u.nombre, COUNT(c.id_cliente) AS clientes, ISNULL(SUM(CAST(c.completo AS int)), 0) AS completos
        FROM dbo.Usuarios u INNER JOIN dbo.UsuarioCarteras w ON w.id_usuario = u.id_usuario AND w.hasta_utc IS NULL
        INNER JOIN @clientes c ON c.cartera = w.cod_cartera
        WHERE u.activo = 1 AND u.rol = 'VENDEDOR' GROUP BY u.id_usuario, u.cuenta, u.nombre;`) as unknown as { recordsets: [AvanceEquipo[], AvanceVendedor[]] };
    return { equipo: recordsets[0][0]!, vendedores: recordsets[1] };
  }

  /** Lo último que se guardó en los clientes. El vendedor y distribución solo ven lo suyo. */
  async reciente(yo: Persona, cuantos: number): Promise<Movimiento[]> {
    return (await (await this.database.pool).request().input('yo', sql.Int, yo.id).input('cuantos', sql.Int, cuantos).query<Movimiento>(`
      SELECT TOP (@cuantos) CAST(h.id_historial AS varchar(20)) AS id, h.fecha_utc AS fecha, h.operacion,
        CASE WHEN h.id_foto IS NOT NULL THEN 'FOTO' WHEN h.id_contacto IS NOT NULL THEN 'CONTACTO' WHEN h.id_punto IS NOT NULL THEN 'PUNTO' ELSE 'CLASIFICACION' END AS sobre,
        u.nombre AS persona, h.id_cliente AS clienteId, c.nombre AS cliente
      FROM dbo.Historial h INNER JOIN dbo.Usuarios u ON u.id_usuario = h.id_usuario INNER JOIN dbo.ClientesERP c ON c.id_cliente = h.id_cliente
      WHERE ${alcance(yo.rol, 'c')} AND ${yo.rol === 'ADMIN' || yo.rol === 'SUPERVISOR' ? '1 = 1' : 'h.id_usuario = @yo'} ORDER BY h.id_historial DESC;`)).recordset;
  }
}
