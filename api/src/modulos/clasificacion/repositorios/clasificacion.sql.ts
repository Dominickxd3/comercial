import { Injectable } from '@nestjs/common';
import sql from 'mssql/msnodesqlv8';

import { DatabaseService } from '../../../baseDatos/database.service';
import type { Persona } from '../../../comun/tipos/persona';
import { anotar, TransaccionCambios } from '../../auditoria/repositorios/transaccion-cambios';
import type { Registro } from '../../auditoria/tipos/registro';
import { alcance } from '../../cartera/utilidades/alcance';
import { type Cambio, type Clasificacion, ClasificacionRepositorio, type ClienteBreve } from '../tipos/clasificacion';

@Injectable()
export class ClasificacionSql extends ClasificacionRepositorio {
  constructor(private readonly database: DatabaseService, private readonly cambios: TransaccionCambios) { super(); }

  async de(yo: Persona, clienteId: number): Promise<Clasificacion> {
    const { recordsets } = await (await this.database.pool).request().input('yo', sql.Int, yo.id).input('cliente', sql.Int, clienteId).query(`
      SELECT v.tipo, v.clasificado_portal AS portal, p.id_cliente AS id, p.nombre, p.cartera
      FROM dbo.vw_ClientesCartera v LEFT JOIN dbo.vw_ClientesCartera p ON p.id_cliente = v.id_principal WHERE v.id_cliente = @cliente;
      SELECT v.id_cliente AS id, v.nombre, v.cartera, CASE WHEN ${alcance(yo.rol, 'v')} THEN 1 ELSE 0 END AS mio
      FROM dbo.vw_ClientesCartera v WHERE v.id_principal = @cliente ORDER BY v.nombre;`) as unknown as
      { recordsets: [Array<{ tipo: Clasificacion['tipo']; portal: boolean; id: number | null; nombre: string; cartera: string | null }>, Array<ClienteBreve & { mio: number }>] };
    const [[fila], terceros] = recordsets;
    return {
      tipo: fila!.tipo, portal: fila!.portal, principal: fila!.id === null ? null : { id: fila!.id, nombre: fila!.nombre, cartera: fila!.cartera },
      terceros: terceros.filter(({ mio }) => mio === 1).map(({ id, nombre, cartera }) => ({ id, nombre, cartera })), totalTerceros: terceros.length,
    };
  }

  async principales(yo: Persona, texto: string): Promise<ClienteBreve[]> {
    const peticion = (await this.database.pool).request().input('yo', sql.Int, yo.id);
    const busqueda = texto.replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(' ').filter(Boolean).slice(0, 6).map((palabra, i) => {
      peticion.input(`palabra${i}`, sql.NVarChar(110), `%${palabra}%`);
      return ` AND (v.nombre COLLATE Latin1_General_CI_AI LIKE @palabra${i} OR v.codigo LIKE @palabra${i} OR v.ruc LIKE @palabra${i})`;
    });
    return (await peticion.query<ClienteBreve>(`
      SELECT TOP (20) v.id_cliente AS id, v.nombre, v.cartera FROM dbo.vw_ClientesCartera v
      WHERE v.tipo = 'PRINCIPAL' AND ${alcance(yo.rol, 'v')}${busqueda.join('')} ORDER BY v.nombre, v.id_cliente;`)).recordset;
  }

  async guardar({ tipo, principalId }: Cambio, registro: Registro): Promise<void> {
    const peticion = (await this.cambios.peticion(registro)).input('tipo', sql.VarChar(10), tipo).input('principal', sql.Int, principalId);
    await this.cambios.ejecutar(peticion, `
      UPDATE dbo.ClienteClasificacion SET tipo = @tipo, id_principal = @principal, modificado_por = @yo, modificado_utc = sysutcdatetime() WHERE id_cliente = @cliente;
      IF @@ROWCOUNT = 0
        INSERT INTO dbo.ClienteClasificacion (id_cliente, tipo, id_principal, modificado_por) VALUES (@cliente, @tipo, @principal, @yo);${anotar({})}`);
  }
}
