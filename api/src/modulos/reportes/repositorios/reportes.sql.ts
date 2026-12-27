import { Injectable } from '@nestjs/common';
import sql from 'mssql/msnodesqlv8';

import { DatabaseService } from '../../../baseDatos/database.service';
import type { OrigenPeticion, Persona } from '../../../comun/tipos/persona';
import { alcance, deVendedor, enCartera } from '../../cartera/utilidades/alcance';
import type { ConsultaReporte, Periodo } from '../validaciones/reporte.validacion';

interface Medidas { clientes: number; ubicaciones: number; fotos: number; contactos: number; clasificaciones: number; aprobados: number; observados: number }
export interface FilaReporte extends Medidas { clave: string; nombre: string }
/** Clientes distintos en cada fecha del gráfico. */
export interface Punto { inicio: string; clientes: number; aprobados: number }
interface Imagen { id: string; tipo: string }
/** Lo que una persona hizo en un cliente. */
export interface Trabajo extends Medidas { clave: string; nombre: string; clienteId: number; cliente: string; activo: boolean; cartera: string | null; fecha: Date;
  direccion: string | null; distrito: string | null; estado: string | null; observacion: string | null; contacto: string | null; cargo: string | null; telefono: string | null; imagenes: Imagen[] }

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

  /** De dónde sale todo el reporte, siempre dentro de lo que alcanza quien pregunta. */
  private async acotar(yo: Persona, consulta: ConsultaReporte) {
    const desde = `FROM dbo.Historial h INNER JOIN dbo.ClientesERP c ON c.id_cliente = h.id_cliente LEFT JOIN dbo.PuntosEntrega p ON p.id_punto = h.id_punto
      LEFT JOIN dbo.CarterasERP k ON k.cod_cartera = c.cod_vendedor INNER JOIN dbo.Usuarios u ON u.id_usuario = ${DUENO} WHERE ${alcance(yo.rol, 'c')}
        AND ${enCartera(consulta.cartera, 'c')} AND ${consulta.vendedor === null ? '1 = 1' : deVendedor('c')} AND h.fecha_utc >= @desde AND h.fecha_utc < @hasta`;
    const pedido = (await this.database.pool).request().input('yo', sql.Int, yo.id).input('cartera', sql.VarChar(3), consulta.cartera).input('vendedor', sql.VarChar(150), consulta.vendedor)
      .input('desde', sql.DateTime2(3), consulta.desde).input('hasta', sql.DateTime2(3), consulta.hasta);
    return { desde, pedido };
  }

  async avance(yo: Persona, consulta: ConsultaReporte): Promise<{ serie: Punto[]; filas: FilaReporte[] }> {
    const { desde, pedido } = await this.acotar(yo, consulta);
    const { recordsets } = await pedido.query(`
        SELECT CONVERT(char(10), ${INICIO[consulta.periodo]}, 23) AS inicio, ${distintos("h.operacion NOT IN ('VALIDAR', 'OBSERVAR')")} AS clientes, ${distintos("h.operacion = 'VALIDAR'")} AS aprobados
        ${desde} GROUP BY ${INICIO[consulta.periodo]} ORDER BY inicio;
        SELECT CAST(u.id_usuario AS varchar(12)) AS clave, u.nombre, ${MEDIDAS}
        ${desde} GROUP BY u.id_usuario, u.nombre ORDER BY clientes DESC, nombre;`) as unknown as
      { recordsets: [Punto[], FilaReporte[]] };
    return { serie: recordsets[0], filas: recordsets[1] };
  }

  /** Cliente por cliente, qué hizo cada persona (o una sola) y cómo quedó: dirección, contacto, estado y las fotos que subió. */
  async detalle(yo: Persona, consulta: ConsultaReporte, persona: number | null, tope: number): Promise<Trabajo[]> {
    const { desde, pedido } = await this.acotar(yo, consulta);
    const { recordsets } = await pedido.input('persona', sql.Int, persona).input('tope', sql.Int, tope).query(`
      SET NOCOUNT ON;
      SELECT TOP (@tope) u.id_usuario, u.nombre, h.id_cliente, c.nombre AS cliente, c.activo, k.nombre AS cartera, MAX(h.fecha_utc) AS fecha, MAX(h.id_punto) AS id_punto, MAX(h.id_contacto) AS id_contacto, ${MEDIDAS}
      INTO #trabajos ${desde} AND (@persona IS NULL OR u.id_usuario = @persona)
      GROUP BY u.id_usuario, u.nombre, h.id_cliente, c.nombre, c.activo, k.nombre ORDER BY u.nombre, u.id_usuario, fecha DESC;
      SELECT CAST(t.id_usuario AS varchar(12)) AS clave, t.nombre, t.id_cliente AS clienteId, t.cliente, t.activo, t.cartera, t.fecha,
        t.clientes, t.ubicaciones, t.fotos, t.contactos, t.clasificaciones, t.aprobados, t.observados,
        p.direccion, p.distrito, p.estado, CASE WHEN p.estado = 'OBSERVADO' THEN p.observacion END AS observacion, o.nombre AS contacto, o.cargo, COALESCE(o.telefono, o.whatsapp) AS telefono
      FROM #trabajos t LEFT JOIN dbo.PuntosEntrega p ON p.id_punto = t.id_punto AND p.activo = 1 LEFT JOIN dbo.Contactos o ON o.id_contacto = t.id_contacto AND o.activo = 1
      ORDER BY t.nombre, t.id_usuario, t.fecha DESC;
      SELECT CAST(f.subida_por AS varchar(12)) AS clave, p.id_cliente AS clienteId, LOWER(CAST(f.id_foto AS varchar(36))) AS id, f.tipo
      FROM dbo.Fotos f INNER JOIN dbo.PuntosEntrega p ON p.id_punto = f.id_punto INNER JOIN #trabajos t ON t.id_usuario = f.subida_por AND t.id_cliente = p.id_cliente
      WHERE f.activo = 1 AND f.subida_utc >= @desde AND f.subida_utc < @hasta ORDER BY f.subida_utc;
      DROP TABLE #trabajos;`) as unknown as { recordsets: [Omit<Trabajo, 'imagenes'>[], (Imagen & { clave: string; clienteId: number })[]] };
    const [trabajos, imagenes] = recordsets;
    return trabajos.map((uno) => ({ ...uno, imagenes: imagenes.filter(({ clave, clienteId }) => clave === uno.clave && clienteId === uno.clienteId).map(({ id, tipo }) => ({ id, tipo })) }));
  }

  async anotarExportacion(yo: Persona, detalle: string, origen: OrigenPeticion): Promise<void> {
    await (await this.database.pool).request().input('yo', sql.Int, yo.id).input('cuenta', sql.VarChar(150), yo.cuenta).input('sesion', sql.UniqueIdentifier, yo.sesion)
      .input('detalle', sql.NVarChar(300), detalle).input('ip', sql.VarChar(45), origen.ip).input('navegador', sql.NVarChar(300), origen.navegador)
      .query(`INSERT INTO dbo.Auditoria (accion, cuenta, id_usuario, id_sesion, detalle, ip, navegador) VALUES ('EXPORTACION', @cuenta, @yo, @sesion, @detalle, @ip, @navegador);`);
  }
}
