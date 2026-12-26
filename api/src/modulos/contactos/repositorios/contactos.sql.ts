import { Injectable } from '@nestjs/common';
import sql from 'mssql/msnodesqlv8';

import { DatabaseService } from '../../../baseDatos/database.service';
import { anotar, TransaccionCambios } from '../../auditoria/repositorios/transaccion-cambios';
import type { Registro } from '../../auditoria/tipos/registro';
import { type ContactoGuardado, ContactosRepositorio, type DatosContacto } from '../tipos/contacto';

@Injectable()
export class ContactosSql extends ContactosRepositorio {
  constructor(private readonly database: DatabaseService, private readonly cambios: TransaccionCambios) { super(); }

  async deCliente(clienteId: number): Promise<ContactoGuardado[]> {
    return (await (await this.database.pool).request().input('cliente', sql.Int, clienteId).query<ContactoGuardado>(`
      SELECT id_contacto AS id, id_cliente AS clienteId, id_punto AS puntoId, nombre, cargo, telefono, whatsapp, correo
      FROM dbo.Contactos WHERE id_cliente = @cliente AND activo = 1 ORDER BY nombre, id_contacto;`)).recordset;
  }

  async crear(datos: DatosContacto, registro: Registro): Promise<number> {
    return this.cambios.ejecutar(this.conContacto(await this.cambios.peticion(registro), datos), `
      INSERT INTO dbo.Contactos (id_cliente, id_punto, nombre, cargo, telefono, whatsapp, correo, creado_por, modificado_por)
      VALUES (@cliente, @punto, @nombre, @cargo, @telefono, @whatsapp, @correo, @yo, @yo);
      SET @id = SCOPE_IDENTITY();${anotar({ punto: '@punto', contacto: '@id' })}`);
  }

  async actualizar(id: number, datos: DatosContacto, registro: Registro): Promise<boolean> {
    return (await this.cambios.ejecutar(this.conContacto(await this.cambios.peticion(registro), datos).input('contacto', sql.Int, id), `
      UPDATE dbo.Contactos SET id_punto = @punto, nombre = @nombre, cargo = @cargo, telefono = @telefono, whatsapp = @whatsapp,
        correo = @correo, modificado_por = @yo, modificado_utc = sysutcdatetime()
      WHERE id_contacto = @contacto AND id_cliente = @cliente AND activo = 1;
      SET @id = CASE WHEN @@ROWCOUNT = 1 THEN @contacto ELSE 0 END;
      IF @id > 0
      BEGIN${anotar({ punto: '@punto', contacto: '@contacto' })}
      END;`)) > 0;
  }

  async retirar(id: number, registro: Registro): Promise<boolean> {
    return (await this.cambios.ejecutar((await this.cambios.peticion(registro)).input('contacto', sql.Int, id), `
      UPDATE dbo.Contactos SET activo = 0, modificado_por = @yo, modificado_utc = sysutcdatetime()
      WHERE id_contacto = @contacto AND id_cliente = @cliente AND activo = 1;
      SET @id = CASE WHEN @@ROWCOUNT = 1 THEN @contacto ELSE 0 END;
      IF @id > 0
      BEGIN${anotar({ contacto: '@contacto' })}
      END;`)) > 0;
  }

  private conContacto(peticion: sql.Request, datos: DatosContacto): sql.Request {
    return peticion.input('punto', sql.Int, datos.puntoId).input('nombre', sql.NVarChar(150), datos.nombre)
      .input('cargo', sql.NVarChar(80), datos.cargo).input('telefono', sql.VarChar(20), datos.telefono)
      .input('whatsapp', sql.VarChar(20), datos.whatsapp).input('correo', sql.VarChar(150), datos.correo);
  }
}
