import { Injectable } from '@nestjs/common';
import sql from 'mssql/msnodesqlv8';

import { DatabaseService } from '../../../baseDatos/database.service';

export interface FilaSolicitud { cuenta: string; nombre: string; fecha: Date; navegador: string | null }

/** Una solicitud sigue pendiente mientras sea lo último que pasó con esa cuenta y nadie le haya dado acceso. */
const PENDIENTES = `FROM dbo.Auditoria s WHERE s.accion = 'ACCESO_SOLICITADO'
  AND NOT EXISTS (SELECT 1 FROM dbo.Auditoria d WHERE d.cuenta = s.cuenta AND d.id_auditoria > s.id_auditoria AND d.accion IN ('ACCESO_SOLICITADO', 'ACCESO_NEGADO'))
  AND NOT EXISTS (SELECT 1 FROM dbo.Usuarios u WHERE u.cuenta = s.cuenta)`;

/** Quiénes comprobaron su identidad al ingresar pero todavía no tienen acceso. Salen de la auditoría: no hay otra tabla que mantener. */
@Injectable()
export class SolicitudesSql {
  constructor(private readonly database: DatabaseService) {}

  async pendientes(): Promise<FilaSolicitud[]> {
    return (await (await this.database.pool).request().query<FilaSolicitud>(`
      SELECT TOP (100) s.cuenta, COALESCE(s.detalle, s.cuenta) AS nombre, s.fecha_utc AS fecha, s.navegador ${PENDIENTES} ORDER BY s.id_auditoria DESC;`)).recordset;
  }

  /** false = ya no estaba pendiente. */
  async negar(cuenta: string, autor: string): Promise<boolean> {
    const { rowsAffected } = await (await this.database.pool).request().input('cuenta', sql.VarChar(150), cuenta).input('autor', sql.NVarChar(150), autor.slice(0, 150)).query(`
      INSERT INTO dbo.Auditoria (accion, cuenta, detalle, realizado_por) SELECT 'ACCESO_NEGADO', s.cuenta, s.detalle, @autor ${PENDIENTES} AND s.cuenta = @cuenta;`);
    return (rowsAffected[0] ?? 0) > 0;
  }
}
