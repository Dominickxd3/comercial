import { Injectable } from '@nestjs/common';
import sql from 'mssql/msnodesqlv8';

import { DatabaseService } from '../../../baseDatos/database.service';
import type { OrigenPeticion, Permiso, Persona, Rol } from '../../../comun/tipos/persona';
import { DE_ANTES, type Excepciones, leerExcepciones } from '../../acceso/utilidades/permisos';

export interface PersonaPermisos { id: number; cuenta: string; nombre: string; rol: Rol; excepciones: Excepciones }

@Injectable()
export class PermisosSql {
  private conDetalle = false;

  constructor(private readonly database: DatabaseService) {}

  /** Si ya se ejecutó el script 015 con la lista detallada: antes de eso la base no acepta los permisos nuevos. */
  async listo(): Promise<boolean> {
    if (this.conDetalle) return true;
    const { recordset } = await (await this.database.pool).request().query<{ id: number | null }>("SELECT OBJECT_ID(N'dbo.CK_PermisosUsuario_Detalle', N'C') AS id;");
    return this.conDetalle = recordset[0]?.id != null;
  }

  async personas(): Promise<PersonaPermisos[]> {
    const pool = await this.database.pool;
    const { recordset } = await pool.request().query<Omit<PersonaPermisos, 'excepciones'>>(`
      SELECT id_usuario AS id, cuenta, nombre, rol FROM dbo.Usuarios WHERE activo = 1 AND rol <> 'ADMIN' ORDER BY nombre;`);
    const cambiados = await this.database.tieneColumna('dbo.PermisosUsuario', 'permitido') ? (await pool.request().query<{ id: number; permiso: string; permitido: boolean }>(`
      SELECT id_usuario AS id, permiso, permitido FROM dbo.PermisosUsuario WHERE permitido IS NOT NULL;`)).recordset : [];
    return recordset.map((persona) => ({ ...persona,
      excepciones: leerExcepciones(cambiados.filter(({ id }) => id === persona.id).map(({ permiso, permitido }) => `${permiso}${permitido ? '+' : '-'}`).join()) }));
  }

  /** Los nombres de permiso salen del catálogo, no de la petición. */
  async guardar(id: number, excepciones: [Permiso, boolean | null][], detalle: string, yo: Persona, origen: OrigenPeticion): Promise<void> {
    const filas = excepciones.map(([permiso, permitido]) => `('${permiso}', ${permitido === null ? 'NULL' : Number(permitido)})`).join(', ');
    await (await this.database.pool).request().input('id', sql.Int, id).input('autor', sql.NVarChar(150), yo.cuenta.slice(0, 150)).input('detalle', sql.NVarChar(300), detalle.slice(0, 300))
      .input('ip', sql.VarChar(45), origen.ip).input('navegador', sql.NVarChar(300), origen.navegador).query(`
        SET NOCOUNT ON; SET XACT_ABORT ON;
        DECLARE @nuevos TABLE (permiso varchar(12) PRIMARY KEY, permitido bit NULL);
        INSERT INTO @nuevos (permiso, permitido) VALUES ${filas};
        BEGIN TRANSACTION;
        DECLARE @cuenta varchar(150) = (SELECT cuenta FROM dbo.Usuarios WITH (UPDLOCK, HOLDLOCK) WHERE id_usuario = @id);
        UPDATE p SET permitido = n.permitido, modificado_por = @autor, modificado_utc = sysutcdatetime()
        FROM dbo.PermisosUsuario p INNER JOIN @nuevos n ON n.permiso = p.permiso
        WHERE p.id_usuario = @id AND ISNULL(CAST(p.permitido AS int), -1) <> ISNULL(CAST(n.permitido AS int), -1);
        UPDATE dbo.PermisosUsuario SET permitido = NULL, modificado_por = @autor, modificado_utc = sysutcdatetime()
        WHERE id_usuario = @id AND permitido IS NOT NULL AND permiso IN (${DE_ANTES.map((uno) => `'${uno}'`).join(', ')});
        INSERT INTO dbo.PermisosUsuario (id_usuario, permiso, permitido, modificado_por)
        SELECT @id, n.permiso, n.permitido, @autor FROM @nuevos n
        WHERE n.permitido IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.PermisosUsuario p WHERE p.id_usuario = @id AND p.permiso = n.permiso);
        INSERT INTO dbo.Auditoria (accion, cuenta, id_usuario, detalle, realizado_por, ip, navegador)
        VALUES ('PERMISOS_CAMBIADOS', @cuenta, @id, @detalle, @autor, @ip, @navegador);
        COMMIT;`);
  }
}
