import { Injectable } from '@nestjs/common';
import sql from 'mssql/msnodesqlv8';

import { DatabaseService } from '../../../baseDatos/database.service';
import type { OrigenPeticion, Persona, Rol } from '../../../comun/tipos/persona';
import type { PuntoEquipo } from '../../auditoria/tipos/registro';
import { leerExcepciones, permisosDe } from '../utilidades/permisos';
import {
  type AperturaSesion, type SesionAbierta, type CuentaPortal, type EstadoSesion, type EstadoSolicitud, type MotivoCierre, type SesionPrevia, SesionesRepositorio,
} from '../tipos/sesion';

interface FilaSesion {
  id: number; cuenta: string; nombre: string; rol: Rol; cerrada: Date | null; motivo: MotivoCierre | null;
  vencida: number; habilitada: number; ultimo: Date | null; excepciones: string | null;
}

/** El usuario del ERP tiene que seguir activo allá; una cuenta de Google depende solo del alta en el portal.
 * Si la cuenta está enlazada a un trabajador, este además debe seguir vigente. */
const HABILITADA = `CASE WHEN u.activo = 1
  AND (u.cuenta LIKE '%@%' OR EXISTS (SELECT 1 FROM dbo.UsuariosERP e WHERE e.cuenta = u.cuenta AND e.activo = 1))
  AND (u.id_trabajador IS NULL OR EXISTS (SELECT 1 FROM dbo.TrabajadoresERP t WHERE t.id_trabajador = u.id_trabajador AND t.vigente = 1))
  THEN 1 ELSE 0 END`;

const EXCEPCIONES = `(SELECT p.permiso + CASE WHEN p.permitido = 1 THEN '+,' ELSE '-,' END FROM dbo.PermisosUsuario p
  WHERE p.id_usuario = u.id_usuario AND p.permitido IS NOT NULL FOR XML PATH(''))`;

@Injectable()
export class SesionesSql extends SesionesRepositorio {
  constructor(private readonly database: DatabaseService) { super(); }

  async credencialesErp(usuario: string, clave: string): Promise<string | null> {
    const { recordset } = await (await this.peticion()).input('usuario', sql.VarChar(50), usuario).input('clave', sql.VarChar(50), clave)
      .query<{ nombre: string }>('EXEC dbo.sp_ComprobarClaveERP @cuenta = @usuario, @clave = @clave;');
    return recordset[0]?.nombre ?? null;
  }

  async cuenta(cuenta: string): Promise<CuentaPortal | null> {
    const { recordset } = await (await this.peticion()).input('cuenta', sql.VarChar(150), cuenta)
      .query<CuentaPortal>(`SELECT u.id_usuario AS id, u.nombre, u.rol, CAST(${HABILITADA} AS bit) AS activo
        FROM dbo.Usuarios u WHERE u.cuenta = @cuenta;`);
    return recordset[0] ?? null;
  }

  async abrir({ usuarioId, cuenta, sesion, reemplazar, inactividadMin, origen, equipo }: AperturaSesion): Promise<SesionPrevia | null> {
    const { recordset } = await this.conLugar(this.conOrigen(await this.peticion(), origen), equipo)
      .input('yo', sql.Int, usuarioId).input('cuenta', sql.VarChar(150), cuenta).input('sesion', sql.UniqueIdentifier, sesion)
      .input('reemplazar', sql.Bit, reemplazar).input('inactividad', sql.Int, inactividadMin)
      .query<SesionPrevia>(`
        SET NOCOUNT ON; SET XACT_ABORT ON;
        DECLARE @previa uniqueidentifier, @inicio datetime2(3), @actividad datetime2(3), @antes nvarchar(300), @enUso bit = 0;
        BEGIN TRANSACTION;
        SELECT @previa = id_sesion, @inicio = inicio_utc, @actividad = ultima_actividad_utc, @antes = navegador
        FROM dbo.Sesiones WITH (UPDLOCK, HOLDLOCK) WHERE id_usuario = @yo AND cerrada_utc IS NULL;
        IF @actividad > DATEADD(minute, -@inactividad, sysutcdatetime()) SET @enUso = 1;
        IF @enUso = 1 AND @reemplazar = 0
        BEGIN
          COMMIT;
          SELECT @inicio AS inicio, @actividad AS ultimaActividad, @antes AS navegador;
          RETURN;
        END;
        IF @previa IS NOT NULL
          UPDATE dbo.Sesiones SET cerrada_utc = sysutcdatetime(), motivo_cierre = CASE WHEN @enUso = 1 THEN 'REEMPLAZADA' ELSE 'VENCIDA' END
          WHERE id_sesion = @previa;
        IF @enUso = 1
          INSERT INTO dbo.Auditoria (accion, cuenta, id_usuario, id_sesion, detalle, ip, navegador)
          VALUES ('SESION_REEMPLAZADA', @cuenta, @yo, @previa, N'Entró desde otro equipo', @ip, @navegador);
        INSERT INTO dbo.Sesiones (id_sesion, id_usuario, ip, navegador) VALUES (@sesion, @yo, @ip, @navegador);
        INSERT INTO dbo.Auditoria (accion, cuenta, id_usuario, id_sesion, ip, navegador, latitud, longitud, precision_m)
        VALUES ('INGRESO', @cuenta, @yo, @sesion, @ip, @navegador, @lat, @lon, @precision);
        COMMIT;`);
    return recordset?.[0] ?? null;
  }

  async vigente(sesion: string, inactividadMin: number, usar: boolean): Promise<EstadoSesion> {
    const excepciones = await this.excepciones();
    const { recordset: [fila] } = await (await this.peticion())
      .input('sesion', sql.UniqueIdentifier, sesion).input('inactividad', sql.Int, inactividadMin).input('usar', sql.Bit, usar)
      .query<FilaSesion>(`
        SET NOCOUNT ON;
        -- Como mucho una escritura por minuto y persona
        UPDATE dbo.Sesiones SET ultima_actividad_utc = sysutcdatetime()
        WHERE @usar = 1 AND id_sesion = @sesion AND cerrada_utc IS NULL AND ultima_actividad_utc < DATEADD(minute, -1, sysutcdatetime())
          AND ultima_actividad_utc > DATEADD(minute, -@inactividad, sysutcdatetime());
        SELECT u.id_usuario AS id, u.cuenta, u.nombre, u.rol, s.cerrada_utc AS cerrada, s.motivo_cierre AS motivo,
          CASE WHEN s.ultima_actividad_utc <= DATEADD(minute, -@inactividad, sysutcdatetime()) THEN 1 ELSE 0 END AS vencida,
          ${HABILITADA} AS habilitada, ${excepciones} AS excepciones,
          (SELECT MAX(a.inicio_utc) FROM dbo.Sesiones a WHERE a.id_usuario = u.id_usuario AND a.id_sesion <> s.id_sesion) AS ultimo
        FROM dbo.Sesiones s INNER JOIN dbo.Usuarios u ON u.id_usuario = s.id_usuario
        WHERE s.id_sesion = @sesion;`);
    if (!fila) return { usuario: null, motivo: null };
    if (fila.cerrada) return { usuario: null, motivo: fila.motivo };
    if (!fila.habilitada) return { usuario: null, motivo: 'REVOCADA' };
    if (fila.vencida) return { usuario: null, motivo: 'VENCIDA' };
    return { usuario: { id: fila.id, cuenta: fila.cuenta, nombre: fila.nombre, rol: fila.rol, permisos: permisosDe(fila.rol, leerExcepciones(fila.excepciones)), sesion, ultimoIngreso: fila.ultimo } };
  }

  async abiertas(inactividadMin: number): Promise<Map<string, SesionAbierta>> {
    const excepciones = await this.excepciones();
    const { recordset } = await (await this.peticion()).input('inactividad', sql.Int, inactividadMin).query<{ sesion: string; inicio: Date; rol: Rol; excepciones: string | null }>(`
      SELECT s.id_sesion AS sesion, s.inicio_utc AS inicio, u.rol, ${excepciones} AS excepciones FROM dbo.Sesiones s INNER JOIN dbo.Usuarios u ON u.id_usuario = s.id_usuario
      WHERE s.cerrada_utc IS NULL AND s.ultima_actividad_utc > DATEADD(minute, -@inactividad, sysutcdatetime()) AND ${HABILITADA} = 1;`);
    return new Map(recordset.map(({ sesion, inicio, rol, excepciones: suyas }) => [sesion.toLowerCase(), { inicio, rol, permisos: permisosDe(rol, leerExcepciones(suyas)) }]));
  }

  async vencer(inactividadMin: number, duracionS: number): Promise<void> {
    await (await this.peticion()).input('inactividad', sql.Int, inactividadMin).input('duracion', sql.Int, duracionS).query(`
      SET NOCOUNT ON; SET XACT_ABORT ON;
      DECLARE @vencidas TABLE (id_sesion uniqueidentifier, id_usuario int, ip varchar(45), navegador nvarchar(300));
      BEGIN TRANSACTION;
      UPDATE dbo.Sesiones SET cerrada_utc = sysutcdatetime(), motivo_cierre = 'VENCIDA'
      OUTPUT inserted.id_sesion, inserted.id_usuario, inserted.ip, inserted.navegador INTO @vencidas
      WHERE cerrada_utc IS NULL AND (ultima_actividad_utc <= DATEADD(minute, -@inactividad, sysutcdatetime()) OR inicio_utc <= DATEADD(second, -@duracion, sysutcdatetime()));
      INSERT INTO dbo.Auditoria (accion, cuenta, id_usuario, id_sesion, detalle, ip, navegador)
      SELECT 'SESION_VENCIDA', u.cuenta, v.id_usuario, v.id_sesion, N'Terminó por tiempo', v.ip, v.navegador
      FROM @vencidas v INNER JOIN dbo.Usuarios u ON u.id_usuario = v.id_usuario;
      COMMIT;`);
  }

  async cerrar(usuario: Persona, origen: OrigenPeticion): Promise<void> {
    await this.conOrigen(await this.peticion(), origen).input('sesion', sql.UniqueIdentifier, usuario.sesion)
      .input('yo', sql.Int, usuario.id).input('cuenta', sql.VarChar(150), usuario.cuenta).query(`
        SET NOCOUNT ON; SET XACT_ABORT ON;
        BEGIN TRANSACTION;
        UPDATE dbo.Sesiones SET cerrada_utc = sysutcdatetime(), motivo_cierre = 'SALIDA' WHERE id_sesion = @sesion AND cerrada_utc IS NULL;
        IF @@ROWCOUNT > 0
          INSERT INTO dbo.Auditoria (accion, cuenta, id_usuario, id_sesion, ip, navegador) VALUES ('SALIDA', @cuenta, @yo, @sesion, @ip, @navegador);
        COMMIT;`);
  }

  async solicitar(cuenta: string, nombre: string, origen: OrigenPeticion, equipo: PuntoEquipo): Promise<EstadoSolicitud> {
    const { recordset } = await this.conLugar(this.conOrigen(await this.peticion(), origen), equipo).input('cuenta', sql.VarChar(150), cuenta).input('nombre', sql.NVarChar(300), nombre)
      .query<{ estado: EstadoSolicitud }>(`
        SET NOCOUNT ON;
        DECLARE @ultima varchar(20) = (SELECT TOP (1) accion FROM dbo.Auditoria
          WHERE cuenta = @cuenta AND accion IN ('ACCESO_SOLICITADO', 'ACCESO_NEGADO') ORDER BY id_auditoria DESC);
        IF @ultima IS NULL
          INSERT INTO dbo.Auditoria (accion, cuenta, detalle, ip, navegador, latitud, longitud, precision_m)
          VALUES ('ACCESO_SOLICITADO', @cuenta, @nombre, @ip, @navegador, @lat, @lon, @precision);
        SELECT CASE WHEN @ultima IS NULL THEN 'ENVIADA' WHEN @ultima = 'ACCESO_NEGADO' THEN 'NEGADA' ELSE 'EN_ESPERA' END AS estado;`);
    return recordset[0]!.estado;
  }

  async anotarRechazo(cuenta: string, detalle: string, origen: OrigenPeticion, equipo: PuntoEquipo): Promise<void> {
    await this.conLugar(this.conOrigen(await this.peticion(), origen), equipo).input('cuenta', sql.VarChar(150), cuenta).input('detalle', sql.NVarChar(300), detalle)
      .query(`INSERT INTO dbo.Auditoria (accion, cuenta, id_usuario, detalle, ip, navegador, latitud, longitud, precision_m)
        SELECT 'INGRESO_RECHAZADO', @cuenta, (SELECT id_usuario FROM dbo.Usuarios WHERE cuenta = @cuenta), @detalle, @ip, @navegador, @lat, @lon, @precision;`);
  }

  /** Hasta que se ejecute el script 015, cada persona tiene lo de su rol. */
  private async excepciones(): Promise<string> { return await this.database.tieneColumna('dbo.PermisosUsuario', 'permitido') ? EXCEPCIONES : 'CAST(NULL AS nvarchar(200))'; }

  private async peticion(): Promise<sql.Request> { return (await this.database.pool).request(); }

  private conLugar(peticion: sql.Request, { punto, precisionM }: PuntoEquipo): sql.Request {
    return peticion.input('lat', sql.Decimal(9, 6), punto?.latitude ?? null).input('lon', sql.Decimal(9, 6), punto?.longitude ?? null).input('precision', sql.Int, precisionM);
  }

  private conOrigen(peticion: sql.Request, origen: OrigenPeticion): sql.Request {
    return peticion.input('ip', sql.VarChar(45), origen.ip).input('navegador', sql.NVarChar(300), origen.navegador);
  }
}
