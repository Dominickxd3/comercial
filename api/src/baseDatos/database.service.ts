import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import sql, { ConnectionPool } from 'mssql/msnodesqlv8';

/** Menos que los hilos de Node (comun/hilos.ts): así queda alguno para las fotos y los archivos. */
const CONEXIONES = 24;

@Injectable()
export class DatabaseService implements OnModuleDestroy {
  private readonly logger = new Logger(DatabaseService.name);
  private poolPromise: Promise<ConnectionPool> | null = null;
  private readonly columnas = new Set<string>();

  constructor(private readonly config: ConfigService) {}

  get pool(): Promise<ConnectionPool> {
    if (!this.poolPromise) {
      const server = this.config.get<string>('database.host', '');
      const user = this.config.get<string>('database.user', '');

      if (!server || !user) {
        throw new Error('La conexión a SQL Server no está configurada.');
      }

      const escapeOdbcSecret = (value: string): string =>
        `{${value.replace(/}/g, '}}')}}`;
      const database = this.config.get<string>(
        'database.name',
        'DB_GP_Comercial',
      );
      const port = this.config.get<number>('database.port', 1433);
      const connectionString = [
        'Driver={ODBC Driver 17 for SQL Server}',
        // Una instancia con nombre (SERVIDOR\\INSTANCIA) no lleva puerto
        `Server=${server.includes('\\') ? server : `${server},${port}`}`,
        `Database=${database}`,
        `Uid=${user}`,
        `Pwd=${escapeOdbcSecret(this.config.get<string>('database.password', ''))}`,
        `Encrypt=${this.config.get<boolean>('database.encrypt', false) ? 'yes' : 'no'}`,
        `TrustServerCertificate=${this.config.get<boolean>('database.trustServerCertificate', true) ? 'yes' : 'no'}`,
      ].join(';');

      const pool = new sql.ConnectionPool(
        { connectionString, pool: { min: 2, max: CONEXIONES, idleTimeoutMillis: 60_000 } } as unknown as sql.config,
      );

      pool.on('error', (error) => {
        this.logger.error(`Error del pool SQL Server: ${error.message}`);
      });

      this.poolPromise = pool.connect().catch((error: unknown) => {
        this.poolPromise = null;
        throw error;
      });
    }

    return this.poolPromise;
  }

  /** Si ya se ejecutó el script que agrega una columna. Mientras falte se vuelve a preguntar, para no tener que reiniciar. */
  async tieneColumna(tabla: string, columna: string): Promise<boolean> {
    const clave = `${tabla}.${columna}`;
    if (this.columnas.has(clave)) return true;
    const { recordset } = await (await this.pool).request().input('tabla', sql.NVarChar(200), tabla).input('columna', sql.NVarChar(128), columna)
      .query<{ largo: number | null }>('SELECT COL_LENGTH(@tabla, @columna) AS largo;');
    if (recordset[0]?.largo == null) return false;
    this.columnas.add(clave);
    return true;
  }

  async onModuleDestroy(): Promise<void> {
    if (!this.poolPromise) return;
    const pool = await this.poolPromise.catch(() => null);
    await pool?.close();
  }
}
