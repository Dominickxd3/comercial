import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import sql from 'mssql/msnodesqlv8';

import { DatabaseService } from '../../../baseDatos/database.service';

const MAXIMO_MS = 90_000;
/** Los tipos de mssql todavía no conocen la espera por consulta. */
interface ConEspera { request(opciones: { requestTimeout: number }): sql.Request }
/** Lo que se copia de cada cliente (database/008), sin las fechas: guardar sin cambiar nada no es un cambio. */
const CLIENTE = ['Id_Analit', 'Ana_Codigo', 'Ana_Descri', 'Ana_Abrevi', 'ana_Ruc', 'CodTipoCliente', 'IdAnalitVendedorCliente', 'cod_vende', 'cod_vende2', 'Ana_DirFac', 'Ana_DirGui',
  'Ana_Telef1', 'Ana_Telef2', 'Ana_email', 'ana_email2', 'ana_contac1', 'ana_contac2', 'COORDENADAS', 'st_anulado'];
/** Se suman las huellas de cada fila: dos cambios iguales en clientes distintos no se anulan entre sí. */
const suma = (columnas: string[], desde: string): string =>
  `(SELECT CONCAT(COUNT(*), '.', SUM(CAST(CAST(HASHBYTES('SHA2_256', CONCAT(${columnas.join(", '|', ")})) AS binary(6)) AS bigint))) FROM dbGP_2024_GP.dbo.${desde})`;
const HUELLA = `SELECT CONCAT(${suma(CLIENTE, "MA001090 WHERE Ana_EsClien = '1'")}, '/', ${suma(['tab_codigo', 'tab_descri', 'st_anulado'], "MA001160 WHERE tab_grupo = '025'")}) AS huella`;

/** Lee el ERP, nunca lo escribe. La copia es la de la tarea de siempre: aquí solo se adelanta. */
@Injectable()
export class VigilanciaSql {
  private readonly servidor: string;

  constructor(private readonly database: DatabaseService, config: ConfigService) { this.servidor = config.get<string>('erp.servidorEnlazado', ''); }

  get configurada(): boolean { return this.servidor !== ''; }

  async huella(): Promise<string> {
    // OPENQUERY no admite parámetros: el nombre viene de la configuración del servidor y la consulta es fija
    const { recordset } = await (await this.database.pool).request().query<{ huella: string }>(
      `SELECT huella FROM OPENQUERY([${this.servidor.replace(/]/g, ']]')}], '${HUELLA.replace(/'/g, "''")}');`);
    return recordset[0]!.huella;
  }

  /** La misma copia de la tarea. Si la tarea ya está copiando, el procedimiento termina sin hacer nada. */
  async copiar(): Promise<void> {
    const pool = await this.database.pool;
    const { recordset: [antes] } = await pool.request().query<{ id: number }>('SELECT ISNULL(MAX(id_sincronizacion), 0) AS id FROM dbo.Sincronizaciones;');
    try {
      await (pool as unknown as ConEspera).request({ requestTimeout: MAXIMO_MS }).input('erp', sql.NVarChar(128), this.servidor).query('EXEC dbo.sp_SincronizarClientesERP @ServidorErp = @erp;');
    } catch (error) {
      if ((error as { number?: number }).number === 229) throw new Error('Falta ejecutar database/017: la cuenta del portal no puede adelantar la copia de clientes.');
      throw error;
    }
    const { recordset: [copia] } = await pool.request().input('antes', sql.BigInt, antes!.id).query<{ estado: string }>(
      'SELECT TOP (1) estado FROM dbo.Sincronizaciones WHERE id_sincronizacion > @antes ORDER BY id_sincronizacion DESC;');
    // La copia en marcha pudo empezar antes del cambio, así que se intenta en la próxima vuelta
    if (copia?.estado !== 'CORRECTA') throw new Error('La copia ya estaba en marcha.');
  }
}
