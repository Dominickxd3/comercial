import { Injectable } from '@nestjs/common';
import sql from 'mssql/msnodesqlv8';

import { DatabaseService } from '../../../baseDatos/database.service';
import { DURACION_S, INACTIVIDAD_MIN } from '../../acceso/tipos/sesion';
import { AdministracionRepositorio, type AltaUsuario, type CambioEstado, type Directorio, type UsuarioCambio, type UsuarioPortal } from '../tipos/usuario';

/** Quien entra con usuario del ERP tiene las carteras que le marcaron allá, y no se eligen aquí. A mano (@carteras = códigos
 * separados por coma, ya validados) solo se dan a las cuentas de Google, que no existen en el ERP. */
const ASIGNAR = `
  DECLARE @antes TABLE (cod varchar(3)); DECLARE @salen TABLE (cod varchar(3)); DECLARE @entran TABLE (cod varchar(3));
  UPDATE dbo.UsuarioCarteras SET hasta_utc = sysutcdatetime(), retirado_por = @autor OUTPUT inserted.cod_cartera INTO @salen
  WHERE id_usuario = @id AND origen = 'MANUAL' AND hasta_utc IS NULL AND CHARINDEX(',' + cod_cartera + ',', @carteras) = 0;
  IF EXISTS (SELECT 1 FROM dbo.Usuarios WHERE id_usuario = @id AND cuenta LIKE '%@%')
  INSERT INTO dbo.UsuarioCarteras (id_usuario, cod_cartera, asignado_por) OUTPUT inserted.cod_cartera INTO @entran
  SELECT @id, c.cod_cartera, @autor FROM dbo.CarterasERP c
  WHERE CHARINDEX(',' + c.cod_cartera + ',', @carteras) > 0
    AND NOT EXISTS (SELECT 1 FROM dbo.UsuarioCarteras a WHERE a.id_usuario = @id AND a.cod_cartera = c.cod_cartera AND a.hasta_utc IS NULL);
  INSERT INTO dbo.Auditoria (accion, cuenta, id_usuario, detalle, realizado_por)
  SELECT x.accion, u.cuenta, u.id_usuario, x.cod, @autor FROM dbo.Usuarios u
  CROSS JOIN (SELECT 'CARTERA_RETIRADA' AS accion, cod FROM @salen UNION ALL SELECT 'CARTERA_ASIGNADA', cod FROM @entran) x
  WHERE u.id_usuario = @id;
  EXEC dbo.sp_AplicarCarterasERP @id_usuario = @id;`;

const TEXTO_ESTADO = { HABILITADO: 'Acceso habilitado', SUSPENDIDO: 'Acceso suspendido', DESACTIVADO: 'Cuenta desactivada' } as const;

@Injectable()
export class AdministracionSql extends AdministracionRepositorio {
  /** Hasta que se ejecute el script 010, una cuenta sin acceso solo puede estar desactivada. */
  private conSuspension = false;

  constructor(private readonly database: DatabaseService) { super(); }

  async usuarios(): Promise<UsuarioPortal[]> {
    const suspendido = await this.admiteSuspender() ? 'u.suspendido' : '0';
    const { recordsets } = await (await this.peticion()).query(`
      SELECT u.id_usuario AS id, u.cuenta, u.nombre, u.rol, u.activo,
        CASE WHEN u.activo = 1 THEN 'HABILITADO' WHEN ${suspendido} = 1 THEN 'SUSPENDIDO' ELSE 'DESACTIVADO' END AS estado,
        CASE WHEN s.id_sesion IS NULL THEN NULL WHEN s.motivo_cierre = 'VENCIDA' THEN 'EXPIRADA' WHEN s.cerrada_utc IS NOT NULL THEN 'CERRADA'
          WHEN s.ultima_actividad_utc <= DATEADD(minute, -${INACTIVIDAD_MIN}, sysutcdatetime()) OR s.inicio_utc <= DATEADD(second, -${DURACION_S}, sysutcdatetime()) THEN 'EXPIRADA'
          ELSE 'ACTIVA' END AS sesion, s.inicio_utc AS ultimoIngreso, s.ultima_actividad_utc AS ultimaActividad, s.cerrada_utc AS cerrada, s.ip, s.navegador,
        t.id_trabajador AS trabajadorId, t.nombre AS trabajador, t.cargo, t.area, t.vigente AS trabajadorVigente, e.activo AS erpActivo
      FROM dbo.Usuarios u OUTER APPLY (SELECT TOP (1) * FROM dbo.Sesiones WHERE id_usuario = u.id_usuario ORDER BY inicio_utc DESC) s
      LEFT JOIN dbo.TrabajadoresERP t ON t.id_trabajador = u.id_trabajador
      LEFT JOIN dbo.UsuariosERP e ON e.cuenta = u.cuenta
      ORDER BY u.activo DESC, u.nombre;
      SELECT a.id_usuario AS id, a.cod_cartera AS codigo FROM dbo.UsuarioCarteras a WHERE a.hasta_utc IS NULL
        AND EXISTS (SELECT 1 FROM dbo.ClientesERP x WHERE x.cod_vendedor = a.cod_cartera AND x.activo = 1) ORDER BY a.cod_cartera;`) as unknown as
      { recordsets: [Array<Omit<UsuarioPortal, 'carteras'>>, Array<{ id: number; codigo: string }>] };
    const [usuarios, carteras] = recordsets;
    return usuarios.map((usuario) => ({ ...usuario, carteras: carteras.filter(({ id }) => id === usuario.id).map(({ codigo }) => codigo) }));
  }

  async carterasErp(): Promise<{ cuenta: string; codigo: string }[]> {
    return (await (await this.peticion()).query<{ cuenta: string; codigo: string }>(`
      SELECT e.cuenta, c.cod_cartera AS codigo FROM dbo.UsuariosERPCarteras c
      INNER JOIN dbo.UsuariosERP e ON e.cuenta = c.cuenta AND e.activo = 1
      WHERE EXISTS (SELECT 1 FROM dbo.ClientesERP x WHERE x.cod_vendedor = c.cod_cartera AND x.activo = 1)
      ORDER BY e.cuenta, c.cod_cartera;`)).recordset;
  }

  /** Cada cliente cuenta para una sola persona: la que subió la primera foto vigente del último de sus puntos en tenerla.
   * Las fotos que se agregan después no le quitan el registro. */
  async registrados(): Promise<{ id: number; clientes: number }[]> {
    return (await (await this.peticion()).query<{ id: number; clientes: number }>(`
      SELECT t.subida_por AS id, COUNT(*) AS clientes FROM (
        SELECT f.subida_por, ROW_NUMBER() OVER (PARTITION BY f.id_cliente ORDER BY f.subida_utc DESC, f.id_punto DESC) AS orden
        FROM (
          SELECT p.id_cliente, p.id_punto, x.subida_por, x.subida_utc,
            ROW_NUMBER() OVER (PARTITION BY p.id_punto ORDER BY x.subida_utc, x.id_foto) AS orden
          FROM dbo.PuntosEntrega p INNER JOIN dbo.Fotos x ON x.id_punto = p.id_punto AND x.activo = 1
          WHERE p.activo = 1) f
        INNER JOIN dbo.vw_ClientesCartera v ON v.id_cliente = f.id_cliente
          AND v.sin_punto = 0 AND v.sin_foto = 0 AND v.por_confirmar = 0 AND v.observado = 0
        WHERE f.orden = 1) t
      WHERE t.orden = 1 GROUP BY t.subida_por;`)).recordset;
  }

  /** Avance de cada cartera. Cumple el cliente con todos sus puntos confirmados y con foto; sin puntos, la vista no marca `sin_foto`. */
  async carteras(): Promise<object[]> {
    return (await (await this.peticion()).query<object>(`
      SELECT k.cod_cartera AS codigo, k.nombre, k.activo, ISNULL(v.clientes, 0) AS clientes, ISNULL(v.completos, 0) AS completos,
        ISNULL(v.conPunto, 0) AS conPunto, ISNULL(v.conFoto, 0) AS conFoto, ISNULL(v.cumplen, 0) AS cumplen, ISNULL(v.nuevos, 0) AS nuevos
      FROM dbo.CarterasERP k
      LEFT JOIN (SELECT cod_vendedor, COUNT(*) AS clientes, SUM(CAST(completo AS int)) AS completos,
          SUM(CASE WHEN sin_punto = 0 THEN 1 ELSE 0 END) AS conPunto,
          SUM(CASE WHEN sin_punto = 0 AND sin_foto = 0 THEN 1 ELSE 0 END) AS conFoto,
          SUM(CASE WHEN sin_punto = 0 AND sin_foto = 0 AND por_confirmar = 0 AND observado = 0 THEN 1 ELSE 0 END) AS cumplen, SUM(CAST(es_nuevo AS int)) AS nuevos
        FROM dbo.vw_ClientesCartera GROUP BY cod_vendedor) v ON v.cod_vendedor = k.cod_cartera
      WHERE v.clientes > 0 OR EXISTS (
        SELECT 1 FROM dbo.UsuarioCarteras a WHERE a.cod_cartera = k.cod_cartera AND a.hasta_utc IS NULL)
      ORDER BY k.nombre;`)).recordset;
  }

  async nombreErp(usuario: string): Promise<string | null> {
    const { recordset } = await (await this.peticion()).input('usuario', sql.VarChar(50), usuario).query<{ nombre: string }>(`
      SELECT nombre FROM dbo.UsuariosERP WHERE cuenta = @usuario AND activo = 1;`);
    return recordset[0]?.nombre ?? null;
  }

  async directorio(): Promise<Directorio> {
    const { recordsets } = await (await this.peticion()).query(`
      SELECT e.cuenta, e.nombre, (SELECT COUNT(*) FROM dbo.UsuariosERPCarteras c INNER JOIN dbo.CarterasERP k ON k.cod_cartera = c.cod_cartera
        WHERE c.cuenta = e.cuenta
          AND EXISTS (SELECT 1 FROM dbo.ClientesERP x WHERE x.cod_vendedor = c.cod_cartera AND x.activo = 1)) AS carteras FROM dbo.UsuariosERP e
      WHERE e.activo = 1 AND NOT EXISTS (SELECT 1 FROM dbo.Usuarios u WHERE u.cuenta = e.cuenta) ORDER BY e.nombre;
      SELECT id_trabajador AS id, nombre, cargo, area FROM dbo.TrabajadoresERP WHERE vigente = 1 ORDER BY nombre;`) as unknown as
      { recordsets: [Directorio['cuentas'], Directorio['trabajadores']] };
    return { cuentas: recordsets[0], trabajadores: recordsets[1] };
  }

  async trabajadorVigente(id: number): Promise<boolean> {
    const { recordset } = await (await this.peticion()).input('id', sql.Int, id)
      .query('SELECT 1 AS si FROM dbo.TrabajadoresERP WHERE id_trabajador = @id AND vigente = 1;');
    return recordset.length > 0;
  }

  async crear(datos: AltaUsuario, autor: string): Promise<number | null> {
    const { recordset } = await this.conCarteras(await this.peticion(), datos.carteras, autor)
      .input('cuenta', sql.VarChar(150), datos.cuenta).input('nombre', sql.NVarChar(150), datos.nombre).input('rol', sql.VarChar(12), datos.rol)
      .input('trabajador', sql.Int, datos.trabajadorId)
      .query<{ id: number | null }>(`
        SET NOCOUNT ON; SET XACT_ABORT ON;
        DECLARE @id int;
        BEGIN TRANSACTION;
        IF NOT EXISTS (SELECT 1 FROM dbo.Usuarios WITH (UPDLOCK, HOLDLOCK) WHERE cuenta = @cuenta)
        BEGIN
          INSERT INTO dbo.Usuarios (cuenta, nombre, rol, id_trabajador, creado_por) VALUES (@cuenta, @nombre, @rol, @trabajador, @autor);
          SET @id = SCOPE_IDENTITY();
          INSERT INTO dbo.Auditoria (accion, cuenta, id_usuario, detalle, realizado_por) VALUES ('USUARIO_CREADO', @cuenta, @id, @rol, @autor);${ASIGNAR}
        END;
        COMMIT;
        SELECT @id AS id;`);
    return recordset[0]?.id ?? null;
  }

  async actualizar(id: number, cambio: UsuarioCambio, autor: string): Promise<boolean> {
    const { recordset } = await this.conCarteras(await this.peticion(), cambio.carteras, autor)
      .input('id', sql.Int, id).input('rol', sql.VarChar(12), cambio.rol).input('activo', sql.Bit, cambio.activo)
      .input('trabajador', sql.Int, cambio.trabajadorId)
      .query<{ existe: number }>(`
        SET NOCOUNT ON; SET XACT_ABORT ON;
        DECLARE @existe int = 0;
        BEGIN TRANSACTION;
        SELECT @existe = 1 FROM dbo.Usuarios WITH (UPDLOCK, HOLDLOCK) WHERE id_usuario = @id;
        IF @existe = 1
        BEGIN
          UPDATE dbo.Usuarios SET rol = @rol, activo = @activo, id_trabajador = @trabajador, modificado_por = @autor, modificado_utc = sysutcdatetime()
          WHERE id_usuario = @id AND (rol <> @rol OR activo <> @activo OR ISNULL(id_trabajador, 0) <> ISNULL(@trabajador, 0));
          IF @@ROWCOUNT > 0
            INSERT INTO dbo.Auditoria (accion, cuenta, id_usuario, detalle, realizado_por)
            SELECT 'USUARIO_MODIFICADO', cuenta, id_usuario, rol + CASE WHEN activo = 1 THEN N' · activo' ELSE N' · sin acceso' END, @autor
            FROM dbo.Usuarios WHERE id_usuario = @id;
          -- Sin acceso: se le cierra la sesión en el momento
          IF @activo = 0
            UPDATE dbo.Sesiones SET cerrada_utc = sysutcdatetime(), motivo_cierre = 'REVOCADA' WHERE id_usuario = @id AND cerrada_utc IS NULL;${ASIGNAR}
        END;
        COMMIT;
        SELECT @existe AS existe;`);
    return recordset[0]?.existe === 1;
  }

  async cambiarEstado(id: number, { estado, motivo }: CambioEstado, autor: string): Promise<boolean> {
    const suspender = await this.admiteSuspender() ? ', suspendido = @suspendido' : '';
    const { recordset } = await (await this.peticion()).input('id', sql.Int, id).input('activo', sql.Bit, estado === 'HABILITADO')
      .input('suspendido', sql.Bit, estado === 'SUSPENDIDO').input('autor', sql.NVarChar(150), autor.slice(0, 150))
      .input('detalle', sql.NVarChar(300), [TEXTO_ESTADO[estado], motivo].filter(Boolean).join(': ').slice(0, 300))
      .query<{ existe: number }>(`
        SET NOCOUNT ON; SET XACT_ABORT ON;
        DECLARE @existe int = 0;
        BEGIN TRANSACTION;
        UPDATE dbo.Usuarios SET activo = @activo${suspender}, modificado_por = @autor, modificado_utc = sysutcdatetime() WHERE id_usuario = @id;
        SET @existe = @@ROWCOUNT;
        IF @existe = 1
        BEGIN
          INSERT INTO dbo.Auditoria (accion, cuenta, id_usuario, detalle, realizado_por)
          SELECT 'USUARIO_MODIFICADO', cuenta, id_usuario, @detalle, @autor FROM dbo.Usuarios WHERE id_usuario = @id;
          IF @activo = 0
            UPDATE dbo.Sesiones SET cerrada_utc = sysutcdatetime(), motivo_cierre = 'REVOCADA' WHERE id_usuario = @id AND cerrada_utc IS NULL;
        END;
        COMMIT;
        SELECT @existe AS existe;`);
    return recordset[0]?.existe === 1;
  }

  async cerrarSesion(id: number, autor: string): Promise<boolean> {
    const { recordset } = await (await this.peticion()).input('id', sql.Int, id).input('autor', sql.NVarChar(150), autor.slice(0, 150)).query<{ n: number }>(`
      SET NOCOUNT ON; SET XACT_ABORT ON;
      DECLARE @n int;
      BEGIN TRANSACTION;
      UPDATE dbo.Sesiones SET cerrada_utc = sysutcdatetime(), motivo_cierre = 'SALIDA' WHERE id_usuario = @id AND cerrada_utc IS NULL;
      SET @n = @@ROWCOUNT;
      IF @n > 0
        INSERT INTO dbo.Auditoria (accion, cuenta, id_usuario, detalle, realizado_por)
        SELECT 'SALIDA', cuenta, id_usuario, N'Un administrador cerró la sesión', @autor FROM dbo.Usuarios WHERE id_usuario = @id;
      COMMIT;
      SELECT @n AS n;`);
    return (recordset[0]?.n ?? 0) > 0;
  }

  async admiteSuspender(): Promise<boolean> {
    if (this.conSuspension) return true;
    const { recordset } = await (await this.peticion()).query<{ si: number }>(`SELECT CASE WHEN COL_LENGTH('dbo.Usuarios', 'suspendido') IS NULL THEN 0 ELSE 1 END AS si;`);
    return this.conSuspension = recordset[0]?.si === 1;
  }

  private async peticion(): Promise<sql.Request> { return (await this.database.pool).request(); }

  private conCarteras(peticion: sql.Request, carteras: string[], autor: string): sql.Request {
    return peticion.input('carteras', sql.VarChar(500), `,${carteras.join(',')},`).input('autor', sql.NVarChar(150), autor.slice(0, 150));
  }
}
