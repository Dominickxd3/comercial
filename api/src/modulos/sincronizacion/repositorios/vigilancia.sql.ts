import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import sql from 'mssql/msnodesqlv8';

import { DatabaseService } from '../../../baseDatos/database.service';

/** La que crea database/003. */
const TAREA = 'Comercial - Clientes ERP cada 5 min';
const ESPERA_MS = 1_000;
const MAXIMO_MS = 90_000;
/** Lo que se copia de cada cliente (database/008), sin las fechas: guardar sin cambiar nada no es un cambio. */
const CLIENTE = ['Id_Analit', 'Ana_Codigo', 'Ana_Descri', 'Ana_Abrevi', 'ana_Ruc', 'CodTipoCliente', 'IdAnalitVendedorCliente', 'cod_vende', 'cod_vende2', 'Ana_DirFac', 'Ana_DirGui',
  'Ana_Telef1', 'Ana_Telef2', 'Ana_email', 'ana_email2', 'ana_contac1', 'ana_contac2', 'COORDENADAS', 'st_anulado'];
/** Se suman las huellas de cada fila: dos cambios iguales en clientes distintos no se anulan entre sí. */
const suma = (columnas: string[], desde: string): string =>
  `(SELECT CONCAT(COUNT(*), '.', SUM(CAST(CAST(HASHBYTES('SHA2_256', CONCAT(${columnas.join(", '|', ")})) AS binary(6)) AS bigint))) FROM dbGP_2024_GP.dbo.${desde})`;
const HUELLA = `SELECT CONCAT(${suma(CLIENTE, "MA001090 WHERE Ana_EsClien = '1'")}, '/', ${suma(['tab_codigo', 'tab_descri', 'st_anulado'], "MA001160 WHERE tab_grupo = '025'")}) AS huella`;

const esperar = (ms: number): Promise<void> => new Promise((listo) => { setTimeout(listo, ms).unref(); });

/** Lee el ERP, nunca lo escribe. La copia la hace la tarea de siempre: aquí solo se adelanta. */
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

  async copiar(): Promise<void> {
    const pool = await this.database.pool;
    const { recordset: [antes] } = await pool.request().query<{ id: number }>('SELECT ISNULL(MAX(id_sincronizacion), 0) AS id FROM dbo.Sincronizaciones;');
    try {
      await pool.request().input('tarea', sql.NVarChar(128), TAREA).query('EXEC msdb.dbo.sp_start_job @job_name = @tarea;');
    } catch (error) {
      // 22022: ya estaba corriendo. Esa copia pudo empezar antes del cambio, así que se intenta en la próxima vuelta
      if ((error as { number?: number }).number === 22022) throw new Error('La copia ya estaba en marcha.');
      throw error;
    }
    for (const limite = Date.now() + MAXIMO_MS; Date.now() < limite;) {
      await esperar(ESPERA_MS);
      const { recordset: [copia] } = await pool.request().input('antes', sql.BigInt, antes!.id).query<{ estado: string }>(
        'SELECT TOP (1) estado FROM dbo.Sincronizaciones WHERE id_sincronizacion > @antes AND fin_utc IS NOT NULL ORDER BY id_sincronizacion;');
      if (copia?.estado === 'CORRECTA') return;
      if (copia) throw new Error('La copia de clientes terminó con error: revisar Sincronización ERP.');
    }
    throw new Error('La copia de clientes no terminó a tiempo.');
  }
}
