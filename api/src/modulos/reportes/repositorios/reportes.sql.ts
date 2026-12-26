import { Injectable } from '@nestjs/common';
import sql from 'mssql/msnodesqlv8';

import { DatabaseService } from '../../../baseDatos/database.service';
import type { OrigenPeticion, Persona } from '../../../comun/tipos/persona';
import { alcance } from '../../cartera/utilidades/alcance';
import type { Agrupado, ConsultaReporte, Periodo } from '../validaciones/reporte.validacion';

export interface FilaReporte { clave: string; nombre: string; detalle: string | null; clientes: number; ubicaciones: number; fotos: number; contactos: number; clasificaciones: number; aprobados: number; observados: number }

const DIA = 'DATEADD(hour, -5, h.fecha_utc)';
/** Día 0 de SQL Server fue lunes: por eso el resto de 7 da el inicio de la semana. */
const INICIO: Record<Periodo, string> = {
  dia: `CAST(${DIA} AS date)`,
  semana: `CAST(DATEADD(day, DATEDIFF(day, 0, ${DIA}) / 7 * 7, 0) AS date)`,
  mes: `CAST(DATEADD(month, DATEDIFF(month, 0, ${DIA}), 0) AS date)`,
};
/** Una aprobación u observación cuenta para quien registró el punto, no para quien lo revisó. */
const DUENO = `CASE WHEN h.operacion IN ('VALIDAR', 'OBSERVAR') THEN p.creado_por ELSE h.id_usuario END`;
const GRUPO: Record<Agrupado, { clave: string; nombre: string; detalle: string }> = {
  vendedor: { clave: 'CAST(u.id_usuario AS varchar(12))', nombre: 'u.nombre', detalle: 'u.rol' },
  cartera: { clave: "ISNULL(h.cod_vendedor, '')", nombre: "ISNULL(k.nombre, N'Sin cartera')", detalle: 'h.cod_vendedor' },
  supervisor: { clave: "ISNULL(c.cod_supervisor, '')", nombre: "ISNULL(s.nombre, N'Sin supervisor')", detalle: 'NULL' },
};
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
    const { clave, nombre, detalle } = GRUPO[consulta.por];
    const desde = `FROM dbo.Historial h INNER JOIN dbo.ClientesERP c ON c.id_cliente = h.id_cliente LEFT JOIN dbo.PuntosEntrega p ON p.id_punto = h.id_punto
      INNER JOIN dbo.Usuarios u ON u.id_usuario = ${DUENO} LEFT JOIN dbo.CarterasERP k ON k.cod_cartera = h.cod_vendedor
      LEFT JOIN dbo.CarterasERP s ON s.cod_cartera = c.cod_supervisor WHERE ${alcance(yo.rol, 'c')}`;
    const { recordsets } = await (await this.database.pool).request().input('yo', sql.Int, yo.id).input('inicio', sql.DateTime2(3), consulta.inicio)
      .input('desde', sql.DateTime2(3), consulta.desde).input('hasta', sql.DateTime2(3), consulta.hasta).query(`
        SELECT CONVERT(char(10), ${INICIO[consulta.periodo]}, 23) AS inicio, ${distintos("h.operacion NOT IN ('VALIDAR', 'OBSERVAR')")} AS clientes, ${distintos("h.operacion = 'VALIDAR'")} AS aprobados
        ${desde} AND h.fecha_utc >= @inicio GROUP BY ${INICIO[consulta.periodo]} ORDER BY inicio;
        SELECT ${clave} AS clave, ${nombre} AS nombre, ${detalle} AS detalle, ${MEDIDAS}
        ${desde} AND h.fecha_utc >= @desde AND h.fecha_utc < @hasta
        GROUP BY ${[clave, nombre, ...(detalle === 'NULL' ? [] : [detalle])].join(', ')} ORDER BY clientes DESC, nombre;`) as unknown as
      { recordsets: [{ inicio: string; clientes: number; aprobados: number }[], FilaReporte[]] };
    return { serie: recordsets[0], filas: recordsets[1] };
  }

  async anotarExportacion(yo: Persona, detalle: string, origen: OrigenPeticion): Promise<void> {
    await (await this.database.pool).request().input('yo', sql.Int, yo.id).input('cuenta', sql.VarChar(150), yo.cuenta).input('sesion', sql.UniqueIdentifier, yo.sesion)
      .input('detalle', sql.NVarChar(300), detalle).input('ip', sql.VarChar(45), origen.ip).input('navegador', sql.NVarChar(300), origen.navegador)
      .query(`INSERT INTO dbo.Auditoria (accion, cuenta, id_usuario, id_sesion, detalle, ip, navegador) VALUES ('EXPORTACION', @cuenta, @yo, @sesion, @detalle, @ip, @navegador);`);
  }
}
