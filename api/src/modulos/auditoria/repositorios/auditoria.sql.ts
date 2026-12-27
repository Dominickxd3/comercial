import { Injectable } from '@nestjs/common';
import sql from 'mssql/msnodesqlv8';

import { DatabaseService } from '../../../baseDatos/database.service';
import type { OrigenPeticion, Persona } from '../../../comun/tipos/persona';
import { AuditoriaRepositorio, type FilaActividad, type FilaHistorial, type FiltroActividad } from '../tipos/registro';

const POR_PAGINA = 25;
const MAX_EXPORTAR = 10_000;
/** Qué filas muestra cada filtro: condición sobre Auditoria (a) o sobre Historial (h). null = esa tabla no participa. */
const de = (...acciones: string[]): string => `a.accion IN (${acciones.map((accion) => `'${accion}'`).join(', ')})`;
const GRUPO: Record<FiltroActividad['grupo'], { accesos: string | null; cambios: string | null }> = {
  TODOS: { accesos: '1 = 1', cambios: '1 = 1' },
  INGRESOS: { accesos: de('INGRESO', 'SALIDA', 'SESION_REEMPLAZADA', 'SESION_VENCIDA'), cambios: null },
  UBICACIONES: { accesos: null, cambios: "h.id_punto IS NOT NULL AND h.id_foto IS NULL AND h.id_contacto IS NULL AND h.operacion NOT IN ('OBSERVAR', 'VALIDAR')" },
  FOTOS: { accesos: de('FOTO_RECHAZADA'), cambios: 'h.id_foto IS NOT NULL' },
  CONTACTOS: { accesos: null, cambios: 'h.id_contacto IS NOT NULL' },
  CLASIFICACION: { accesos: null, cambios: 'h.id_punto IS NULL AND h.id_foto IS NULL AND h.id_contacto IS NULL' },
  REVISIONES: { accesos: null, cambios: "h.operacion IN ('OBSERVAR', 'VALIDAR')" },
  PERMISOS: { accesos: de('USUARIO_CREADO', 'USUARIO_MODIFICADO', 'CARTERA_ASIGNADA', 'CARTERA_RETIRADA', 'ACCESO_SOLICITADO', 'ACCESO_NEGADO', 'EXPORTACION', 'CLAVE_MAPA', 'PERMISOS_CAMBIADOS'), cambios: null },
  RECHAZOS: { accesos: de('INGRESO_RECHAZADO', 'FOTO_RECHAZADA'), cambios: null },
};
/** Ingresos y accesos, con las mismas columnas que los cambios de clientes. `cliente` lleva tipo porque se busca en ella aun sin la otra mitad. */
const ACCESOS = `SELECT 'A' + CAST(a.id_auditoria AS varchar(20)) AS id, a.fecha_utc AS fecha, a.accion AS evento, NULL AS sobre, u.nombre AS persona, a.cuenta, u.rol, NULL AS cartera,
    a.realizado_por AS autor, NULL AS clienteId, CAST(NULL AS nvarchar(200)) AS cliente, NULL AS punto, a.detalle, NULL AS fotoId, NULL AS anteriores, NULL AS nuevos, NULL AS latAntes, NULL AS lonAntes, a.id_usuario AS usuarioId,
    NULL AS puntoLatitude, NULL AS puntoLongitude, a.latitud AS latitude, a.longitud AS longitude, a.precision_m AS precisionM, NULL AS distanciaM, NULL AS gps, a.ip, a.navegador
  FROM dbo.Auditoria a LEFT JOIN dbo.Usuarios u ON u.id_usuario = a.id_usuario`;
const CAMBIOS = `SELECT 'H' + CAST(h.id_historial AS varchar(20)) AS id, h.fecha_utc AS fecha, h.operacion AS evento,
    CASE WHEN h.id_foto IS NOT NULL THEN 'FOTO' WHEN h.id_contacto IS NOT NULL THEN 'CONTACTO' WHEN h.id_punto IS NOT NULL THEN 'PUNTO' ELSE 'CLASIFICACION' END AS sobre,
    u.nombre AS persona, u.cuenta, u.rol, k.nombre AS cartera, CAST(NULL AS nvarchar(150)) AS autor, h.id_cliente AS clienteId, c.nombre AS cliente, p.nombre AS punto, h.motivo AS detalle,
    CAST(h.id_foto AS varchar(36)) AS fotoId, h.datos_anteriores AS anteriores, h.datos_nuevos AS nuevos, h.latitud_anterior AS latAntes, h.longitud_anterior AS lonAntes,
    h.id_usuario AS usuarioId, h.latitud_nueva AS puntoLatitude, h.longitud_nueva AS puntoLongitude,
    h.latitud_usuario AS latitude, h.longitud_usuario AS longitude, h.precision_m AS precisionM, h.distancia_m AS distanciaM, h.gps_estado AS gps, h.ip, h.navegador
  FROM dbo.Historial h INNER JOIN dbo.Usuarios u ON u.id_usuario = h.id_usuario
  INNER JOIN dbo.ClientesERP c ON c.id_cliente = h.id_cliente LEFT JOIN dbo.PuntosEntrega p ON p.id_punto = h.id_punto
  LEFT JOIN dbo.CarterasERP k ON k.cod_cartera = h.cod_vendedor`;

@Injectable()
export class AuditoriaSql extends AuditoriaRepositorio {
  constructor(private readonly database: DatabaseService) { super(); }

  /** La ubicación del equipo la filtra el servicio por rol; la distancia al punto queda solo en la auditoría. */
  async historial(clienteId: number): Promise<FilaHistorial[]> {
    return (await (await this.peticion()).input('cliente', sql.Int, clienteId).query<FilaHistorial>(`
      SELECT TOP (100) h.id_historial AS id, h.fecha_utc AS fecha, h.operacion, u.nombre AS usuario, h.motivo,
        CASE WHEN h.id_foto IS NOT NULL THEN 'FOTO' WHEN h.id_contacto IS NOT NULL THEN 'CONTACTO'
          WHEN h.id_punto IS NOT NULL THEN 'PUNTO' ELSE 'CLASIFICACION' END AS sobre,
        COALESCE(k.nombre, p.nombre) AS nombre, h.datos_anteriores AS anteriores, h.datos_nuevos AS nuevos,
        h.latitud_anterior AS latAntes, h.longitud_anterior AS lonAntes, h.latitud_nueva AS latNueva, h.longitud_nueva AS lonNueva,
        h.gps_estado AS gps, h.latitud_usuario AS latitude, h.longitud_usuario AS longitude, h.precision_m AS precisionM
      FROM dbo.Historial h INNER JOIN dbo.Usuarios u ON u.id_usuario = h.id_usuario
      LEFT JOIN dbo.PuntosEntrega p ON p.id_punto = h.id_punto LEFT JOIN dbo.Contactos k ON k.id_contacto = h.id_contacto
      WHERE h.id_cliente = @cliente ORDER BY h.id_historial DESC;`)).recordset;
  }

  /** Primero se elige qué filas van en la página, sin leer sus textos largos; después se traen completas solo esas. */
  async actividad(filtro: FiltroActividad): Promise<{ total: number; filas: FilaActividad[] }> {
    const { recordsets: [[cuantas], pagina] } = await this.conFiltro(await this.peticion(), filtro).input('salto', sql.Int, (filtro.pagina - 1) * POR_PAGINA)
      .input('cuantas', sql.Int, POR_PAGINA).query(`
        SELECT COUNT(*) AS total FROM (${this.partes(filtro)}) t ${this.donde(filtro)};
        SELECT t.id FROM (${this.partes(filtro)}) t ${this.donde(filtro)} ORDER BY t.fecha DESC, t.id DESC OFFSET @salto ROWS FETCH NEXT @cuantas ROWS ONLY;`) as unknown as
      { recordsets: [{ total: number }[], { id: string }[]] };
    const total = cuantas?.total ?? 0;
    if (pagina.length === 0) return { total, filas: [] };
    const de = (letra: string): string => pagina.filter(({ id }) => id.startsWith(letra)).map(({ id }) => Number(id.slice(1))).join(', ') || '0';
    const { recordset } = await (await this.peticion()).query<FilaActividad & { usuarioId: number }>(`
      ${ACCESOS} WHERE a.id_auditoria IN (${de('A')}) UNION ALL ${CAMBIOS} WHERE h.id_historial IN (${de('H')});`);
    const completas = new Map(recordset.map(({ usuarioId: _usuario, ...fila }) => [fila.id, fila as FilaActividad]));
    return { total, filas: pagina.flatMap(({ id }) => completas.get(id) ?? []) };
  }

  async cambio(id: number): Promise<FilaActividad | null> {
    const { recordset } = await (await this.peticion()).input('id', sql.BigInt, id).query<FilaActividad & { usuarioId: number }>(`${CAMBIOS} WHERE h.id_historial = @id;`);
    if (!recordset[0]) return null;
    const { usuarioId: _usuario, ...fila } = recordset[0];
    return fila;
  }

  async exportar(yo: Persona, filtro: FiltroActividad, origen: OrigenPeticion): Promise<FilaActividad[]> {
    return (await this.conFiltro(await this.peticion(), filtro).input('yo', sql.Int, yo.id).input('cuenta', sql.VarChar(150), yo.cuenta)
      .input('sesion', sql.UniqueIdentifier, yo.sesion).input('ip', sql.VarChar(45), origen.ip).input('navegador', sql.NVarChar(300), origen.navegador).query<FilaActividad>(`
        SET NOCOUNT ON;
        SELECT TOP (${MAX_EXPORTAR}) t.* FROM (${this.partes(filtro)}) t ${this.donde(filtro)} ORDER BY t.fecha DESC, t.id DESC;
        DECLARE @filas int = @@ROWCOUNT;
        INSERT INTO dbo.Auditoria (accion, cuenta, id_usuario, id_sesion, detalle, ip, navegador)
        VALUES ('EXPORTACION', @cuenta, @yo, @sesion, CAST(@filas AS nvarchar(10)) + N' registros de auditoría', @ip, @navegador);`)).recordset;
  }

  private partes({ grupo }: FiltroActividad): string {
    const { accesos, cambios } = GRUPO[grupo];
    return [accesos && `${ACCESOS} WHERE ${accesos}`, cambios && `${CAMBIOS} WHERE ${cambios}`].filter(Boolean).join(' UNION ALL ');
  }

  private donde({ buscar, desde, hasta, usuario, cliente }: FiltroActividad): string {
    const condiciones = [
      buscar && `(${['persona', 'cuenta', 'cliente', 'detalle', 'autor', 'ip'].map((campo) => `t.${campo} COLLATE Latin1_General_CI_AI LIKE @buscar`).join(' OR ')})`,
      desde && 't.fecha >= @desde', hasta && 't.fecha < @hasta', usuario !== null && 't.usuarioId = @usuario', cliente !== null && 't.clienteId = @cliente',
    ].filter(Boolean);
    return condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '';
  }

  private conFiltro(peticion: sql.Request, { buscar, desde, hasta, usuario, cliente }: FiltroActividad): sql.Request {
    return peticion.input('buscar', sql.NVarChar(160), buscar && `%${buscar.replace(/[[%_]/g, '[$&]')}%`).input('desde', sql.DateTime2(3), desde)
      .input('hasta', sql.DateTime2(3), hasta).input('usuario', sql.Int, usuario).input('cliente', sql.Int, cliente);
  }

  async resumen(): Promise<object> {
    return (await (await this.peticion()).query<object>(`
      SELECT (SELECT COUNT(*) FROM dbo.Usuarios WHERE activo = 1) AS autorizados, (SELECT COUNT(*) FROM dbo.Usuarios WHERE activo = 0) AS retirados,
        (SELECT COUNT(*) FROM dbo.Auditoria) + (SELECT COUNT(*) FROM dbo.Historial) AS eventos;`)).recordset[0]!;
  }

  private async peticion(): Promise<sql.Request> { return (await this.database.pool).request(); }
}
