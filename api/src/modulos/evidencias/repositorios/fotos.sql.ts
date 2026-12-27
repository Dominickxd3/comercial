import { ConflictException, Injectable } from '@nestjs/common';
import sql from 'mssql/msnodesqlv8';

import { DatabaseService } from '../../../baseDatos/database.service';
import { anotar, TransaccionCambios } from '../../auditoria/repositorios/transaccion-cambios';
import type { Contexto, Registro } from '../../auditoria/tipos/registro';
import { type FotoGuardada, type FotoNueva, FotosRepositorio } from '../tipos/foto';

const COLUMNAS_FOTO = `f.id_foto AS id, f.id_punto AS puntoId, p.id_cliente AS clienteId, f.tipo, f.origen, f.subida_utc AS subida, u.nombre AS subidaPor,
  f.activo AS activa, f.retirada_utc AS retirada, r.nombre AS retiradaPor`;
const DESDE_FOTO = `dbo.Fotos f INNER JOIN dbo.PuntosEntrega p ON p.id_punto = f.id_punto INNER JOIN dbo.Usuarios u ON u.id_usuario = f.subida_por
  LEFT JOIN dbo.Usuarios r ON r.id_usuario = f.retirada_por`;

@Injectable()
export class FotosSql extends FotosRepositorio {
  constructor(private readonly database: DatabaseService, private readonly cambios: TransaccionCambios) { super(); }

  async deCliente(clienteId: number): Promise<FotoGuardada[]> {
    return (await (await this.database.pool).request().input('cliente', sql.Int, clienteId).query<FotoGuardada>(`
      SELECT ${COLUMNAS_FOTO} FROM ${DESDE_FOTO} WHERE p.id_cliente = @cliente AND f.activo = 1 ORDER BY f.subida_utc;`)).recordset;
  }

  async versiones(clienteId: number): Promise<FotoGuardada[]> {
    return (await (await this.database.pool).request().input('cliente', sql.Int, clienteId).query<FotoGuardada>(`
      SELECT ${COLUMNAS_FOTO} FROM ${DESDE_FOTO} WHERE p.id_cliente = @cliente ORDER BY f.id_punto, f.tipo, f.subida_utc DESC;`)).recordset;
  }

  async foto(id: string): Promise<FotoGuardada | null> {
    return (await (await this.database.pool).request().input('foto', sql.UniqueIdentifier, id).query<FotoGuardada>(`
      SELECT ${COLUMNAS_FOTO} FROM ${DESDE_FOTO} WHERE f.id_foto = @foto;`)).recordset[0] ?? null;
  }

  async nombreCliente(clienteId: number): Promise<string> {
    return (await (await this.database.pool).request().input('cliente', sql.Int, clienteId).query<{ nombre: string }>(`
      SELECT c.nombre + CASE WHEN c.ruc LIKE '%[^0]%' AND EXISTS (SELECT 1 FROM dbo.ClientesERP o WHERE o.nombre = c.nombre AND o.id_cliente <> c.id_cliente) THEN N' ' + c.ruc ELSE N'' END AS nombre
      FROM dbo.ClientesERP c WHERE c.id_cliente = @cliente;`)).recordset[0]?.nombre ?? '';
  }

  async crear(foto: FotoNueva, registro: Registro): Promise<void> {
    const peticion = (await this.cambios.peticion(registro)).input('foto', sql.UniqueIdentifier, foto.id).input('punto', sql.Int, foto.puntoId)
      .input('tipo', sql.VarChar(10), foto.tipo).input('origen', sql.VarChar(8), foto.origen)
      .input('bytes', sql.Int, foto.bytes).input('sha', sql.Char(64), foto.sha256).input('subida', sql.DateTime2(3), foto.subida);
    await this.cambios.ejecutar(peticion, `
      INSERT INTO dbo.Fotos (id_foto, id_punto, tipo, origen, tamano_bytes, sha256, subida_por, subida_utc)
      VALUES (@foto, @punto, @tipo, @origen, @bytes, @sha, @yo, @subida);${anotar({ punto: '@punto', foto: '@foto' })}`).catch((error: unknown) => {
      if (error instanceof Error && error.message.includes('CK_Fotos_Tipo')) throw new ConflictException('Todavía no se puede guardar la «Foto del cliente»: falta ejecutar el script 013 en la base. Elige otro tipo o avisa a Sistemas.');
      throw error;
    });
  }

  async anotarRechazo({ yo, origen }: Contexto, detalle: string): Promise<void> {
    await (await this.database.pool).request().input('yo', sql.Int, yo.id).input('cuenta', sql.VarChar(150), yo.cuenta).input('sesion', sql.UniqueIdentifier, yo.sesion)
      .input('detalle', sql.NVarChar(300), detalle).input('ip', sql.VarChar(45), origen.ip).input('navegador', sql.NVarChar(300), origen.navegador)
      .query(`INSERT INTO dbo.Auditoria (accion, cuenta, id_usuario, id_sesion, detalle, ip, navegador)
        VALUES ('FOTO_RECHAZADA', @cuenta, @yo, @sesion, @detalle, @ip, @navegador);`);
  }

  async retirar(id: string, puntoId: number, registro: Registro): Promise<boolean> {
    return (await this.cambios.ejecutar((await this.cambios.peticion(registro)).input('foto', sql.UniqueIdentifier, id).input('punto', sql.Int, puntoId), `
      UPDATE dbo.Fotos SET activo = 0, retirada_por = @yo, retirada_utc = sysutcdatetime() WHERE id_foto = @foto AND activo = 1;
      SET @id = @@ROWCOUNT;
      IF @id > 0
      BEGIN${anotar({ punto: '@punto', foto: '@foto' })}
      END;`)) > 0;
  }
}
