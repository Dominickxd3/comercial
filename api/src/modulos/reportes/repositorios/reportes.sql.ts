import { Injectable } from '@nestjs/common';
import sql from 'mssql/msnodesqlv8';

import { DatabaseService } from '../../../baseDatos/database.service';
import type { OrigenPeticion, Persona } from '../../../comun/tipos/persona';
import { alcance, deVendedor, enCartera } from '../../cartera/utilidades/alcance';
import type { ConsultaReporte, Periodo } from '../validaciones/reporte.validacion';

export interface FilaReporte { clave: string; nombre: string; clientes: number; ubicaciones: number; fotos: number; contactos: number; clasificaciones: number; aprobados: number; observados: number }

const DIA = 'DATEADD(hour, -5, h.fecha_utc)';
/** Día 0 de SQL Server fue lunes: por eso el resto de 7 da el inicio de la semana. */
const INICIO: Record<Periodo, string> = {
  dia: `CAST(${DIA} AS date)`,
  semana: `CAST(DATEADD(day, DATEDIFF(day, 0, ${DIA}) / 7 * 7, 0) AS date)`,
  mes: `CAST(DATEADD(month, DATEDIFF(month, 0, ${DIA}), 0) AS date)`,
};
/** Una aprobación u observación cuenta para quien registró el punto, no para quien lo revisó. */
const DUENO = `CASE WHEN h.operacion IN ('VALIDAR', 'OBSERVAR') THEN p.creado_por ELSE h.id_usuario END`;
const distintos = (condicion: string): string => `COUNT(DISTINCT CASE WHEN ${condicion} THEN h.id_cliente END)`;
const PUNTO = 'h.id_punto IS NOT NULL AND h.id_foto IS NULL AND h.id_contacto IS NULL';
/** Se cuentan clientes, no guardados: corregir cinco veces la misma dirección vale uno. */
const MEDIDAS = `
  ${distintos("h.operacion NOT IN ('VALIDAR', 'OBSERVAR')")} AS clientes,
  ${distintos(`${PUNTO} AND h.operacion IN ('CREAR', 'MODIFICAR', 'CONFIRMAR') AND h.latitud_nueva IS NOT NULL`)} AS ubicaciones,
  SUM(CASE WHEN h.id_foto IS NOT NULL AND h.operacion = 'CREAR' THEN 1 ELSE 0 END) AS fotos,
  ${distintos("h.id_contacto IS NOT NULL AND h.operacion IN ('CREAR', 'MODIFICAR')")} AS contactos,
  ${distintos('h.id_punto IS NULL AND h.id_foto IS NULL AND h.id_contacto IS NULL')} AS clasificaciones,
  ${distintos("h.operacion = 'VALIDAR'")} AS aprobados, ${distintos("h.operacion = 'OBSERVAR'")} AS observados`;

@Injectable()
export class ReportesSql {
  constructor(private readonly database: DatabaseService) {}

  async avance(yo: Persona, consulta: ConsultaReporte): Promise<{ serie: { inicio: string; clientes: number; aprobados: number }[]; filas: FilaReporte[] }> {
    const desde = `FROM dbo.Historial h INNER JOIN dbo.ClientesERP c ON c.id_cliente = h.id_cliente LEFT JOIN dbo.PuntosEntrega p ON p.id_punto = h.id_punto
      INNER JOIN dbo.Usuarios u ON u.id_usuario = ${DUENO} WHERE ${alcance(yo.rol, 'c')}
        AND ${enCartera(consulta.cartera, 'c')} AND ${consulta.vendedor === null ? '1 = 1' : deVendedor('c')} AND h.fecha_utc >= @desde AND h.fecha_utc < @hasta`;
    const { recordsets } = await (await this.database.pool).request().input('yo', sql.Int, yo.id).input('cartera', sql.VarChar(3), consulta.cartera).input('vendedor', sql.VarChar(150), consulta.vendedor)
      .input('desde', sql.DateTime2(3), consulta.desde).input('hasta', sql.DateTime2(3), consulta.hasta).query(`
        SELECT CONVERT(char(10), ${INICIO[consulta.periodo]}, 23) AS inicio, ${distintos("h.operacion NOT IN ('VALIDAR', 'OBSERVAR')")} AS clientes, ${distintos("h.operacion = 'VALIDAR'")} AS aprobados
        ${desde} GROUP BY ${INICIO[consulta.periodo]} ORDER BY inicio;
        SELECT CAST(u.id_usuario AS varchar(12)) AS clave, u.nombre, ${MEDIDAS}
        ${desde} GROUP BY u.id_usuario, u.nombre ORDER BY clientes DESC, nombre;`) as unknown as
      { recordsets: [{ inicio: string; clientes: number; aprobados: number }[], FilaReporte[]] };
    return { serie: recordsets[0], filas: recordsets[1] };
  }

  async anotarExportacion(yo: Persona, detalle: string, origen: OrigenPeticion): Promise<void> {
    await (await this.database.pool).request().input('yo', sql.Int, yo.id).input('cuenta', sql.VarChar(150), yo.cuenta).input('sesion', sql.UniqueIdentifier, yo.sesion)
      .input('detalle', sql.NVarChar(300), detalle).input('ip', sql.VarChar(45), origen.ip).input('navegador', sql.NVarChar(300), origen.navegador)
      .query(`INSERT INTO dbo.Auditoria (accion, cuenta, id_usuario, id_sesion, detalle, ip, navegador) VALUES ('EXPORTACION', @cuenta, @yo, @sesion, @detalle, @ip, @navegador);`);
  }
}
