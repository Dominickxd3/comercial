import { Injectable } from '@nestjs/common';
import sql from 'mssql/msnodesqlv8';

import { DatabaseService } from '../../../baseDatos/database.service';
import type { Registro } from '../tipos/registro';
import { distanciaM } from '../utilidades/distancia';

const coordenada = sql.Decimal(9, 6);

/** Anota el cambio dentro de la misma transacción. Recibe solo nombres de variables SQL, nunca datos. */
export const anotar = (ids: { punto?: string; contacto?: string; foto?: string }): string => `
  INSERT INTO dbo.Historial (id_cliente, id_punto, id_contacto, id_foto, operacion, id_usuario, id_sesion, cod_vendedor, motivo,
    datos_anteriores, datos_nuevos, latitud_anterior, longitud_anterior, latitud_google, longitud_google, latitud_nueva, longitud_nueva,
    gps_estado, latitud_usuario, longitud_usuario, precision_m, gps_utc, distancia_m, ip, navegador)
  SELECT id_cliente, ${ids.punto ?? 'NULL'}, ${ids.contacto ?? 'NULL'}, ${ids.foto ?? 'NULL'}, @operacion, @yo, @sesion, cod_vendedor, @motivo,
    @antes, @despues, @latAntes, @lonAntes, @latGoogle, @lonGoogle, @latNueva, @lonNueva,
    @gps, @latEquipo, @lonEquipo, @precision, CASE WHEN @gps = 'OBTENIDA' THEN sysutcdatetime() END, @distancia, @ip, @navegador
  FROM dbo.ClientesERP WHERE id_cliente = @cliente;`;

/** Guarda un cambio y su historial juntos. Lo usan los repositorios de puntos, contactos y fotos. */
@Injectable()
export class TransaccionCambios {
  constructor(private readonly database: DatabaseService) {}

  /** Todo o nada. Devuelve el id creado, o 0 si no se encontró qué cambiar. */
  async ejecutar(peticion: sql.Request, cuerpo: string): Promise<number> {
    const { recordset } = await peticion.query<{ id: number | null }>(`
      SET NOCOUNT ON; SET XACT_ABORT ON;
      DECLARE @id int;
      BEGIN TRANSACTION;
      -- Un guardado a la vez por cliente: así nunca quedan dos puntos principales
      SELECT @id = id_cliente FROM dbo.ClientesERP WITH (UPDLOCK, HOLDLOCK) WHERE id_cliente = @cliente;
      ${cuerpo}
      COMMIT;
      SELECT @id AS id;`);
    return Number(recordset[0]?.id ?? 0);
  }

  async peticion(r: Registro): Promise<sql.Request> {
    const { punto } = r.equipo;
    return (await this.database.pool).request()
      .input('yo', sql.Int, r.yo.id).input('sesion', sql.UniqueIdentifier, r.yo.sesion).input('cliente', sql.Int, r.clienteId)
      .input('operacion', sql.VarChar(12), r.operacion).input('motivo', sql.NVarChar(300), r.motivo)
      .input('antes', sql.NVarChar(sql.MAX), r.anteriores && JSON.stringify(r.anteriores))
      .input('despues', sql.NVarChar(sql.MAX), r.nuevos && JSON.stringify(r.nuevos))
      .input('latAntes', coordenada, r.puntoAnterior?.latitude ?? null).input('lonAntes', coordenada, r.puntoAnterior?.longitude ?? null)
      .input('latGoogle', coordenada, r.puntoGoogle?.latitude ?? null).input('lonGoogle', coordenada, r.puntoGoogle?.longitude ?? null)
      .input('latNueva', coordenada, r.puntoNuevo?.latitude ?? null).input('lonNueva', coordenada, r.puntoNuevo?.longitude ?? null)
      .input('gps', sql.VarChar(13), r.equipo.estado).input('latEquipo', coordenada, punto?.latitude ?? null)
      .input('lonEquipo', coordenada, punto?.longitude ?? null).input('precision', sql.Int, r.equipo.precisionM)
      .input('distancia', sql.Int, punto && r.puntoNuevo ? distanciaM(punto, r.puntoNuevo) : null)
      .input('ip', sql.VarChar(45), r.origen.ip).input('navegador', sql.NVarChar(300), r.origen.navegador);
  }
}
