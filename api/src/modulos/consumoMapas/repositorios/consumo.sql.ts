import { Injectable } from '@nestjs/common';
import sql from 'mssql/msnodesqlv8';

import { DatabaseService } from '../../../baseDatos/database.service';
import type { OrigenPeticion, Persona } from '../../../comun/tipos/persona';
import type { Registro, Servicio } from '../tipos/consumo';

@Injectable()
export class ConsumoSql {
  constructor(private readonly database: DatabaseService) {}

  /** Si ya se ejecutó el script 014. */
  listo(): Promise<boolean> { return this.database.tieneColumna('dbo.ConsumoGoogle', 'dia'); }

  async sumar(dia: string, servicio: Servicio, rechazada: boolean): Promise<void> {
    await (await this.database.pool).request().input('dia', sql.VarChar(10), dia).input('servicio', sql.VarChar(12), servicio)
      .input('consultas', sql.Int, rechazada ? 0 : 1).input('rechazadas', sql.Int, rechazada ? 1 : 0).query(`
      SET XACT_ABORT ON;
      BEGIN TRANSACTION;
      UPDATE dbo.ConsumoGoogle WITH (UPDLOCK, SERIALIZABLE) SET consultas = consultas + @consultas, rechazadas = rechazadas + @rechazadas
      WHERE dia = CONVERT(date, @dia, 23) AND servicio = @servicio;
      IF @@ROWCOUNT = 0 INSERT dbo.ConsumoGoogle (dia, servicio, consultas, rechazadas) VALUES (CONVERT(date, @dia, 23), @servicio, @consultas, @rechazadas);
      COMMIT TRANSACTION;`);
  }

  async anotarCambioDeClave(yo: Persona, detalle: string, origen: OrigenPeticion): Promise<void> {
    await (await this.database.pool).request().input('cuenta', sql.VarChar(150), yo.cuenta).input('yo', sql.Int, yo.id).input('autor', sql.NVarChar(150), yo.nombre.slice(0, 150))
      .input('detalle', sql.NVarChar(300), detalle).input('ip', sql.VarChar(45), origen.ip).input('navegador', sql.NVarChar(300), origen.navegador).query(`
      INSERT INTO dbo.Auditoria (accion, cuenta, id_usuario, detalle, realizado_por, ip, navegador) VALUES ('CLAVE_MAPA', @cuenta, @yo, @detalle, @autor, @ip, @navegador);`);
  }

  async desde(dia: string): Promise<Registro[]> {
    const { recordset } = await (await this.database.pool).request().input('dia', sql.VarChar(10), dia).query<Registro>(`
      SELECT CONVERT(varchar(10), dia, 23) AS dia, servicio, consultas, rechazadas FROM dbo.ConsumoGoogle WHERE dia >= CONVERT(date, @dia, 23) ORDER BY dia DESC;`);
    return recordset;
  }
}
