import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { isAbsolute, join } from 'node:path';
import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

const ARCHIVO = 'clave-mapa.txt';

/** La clave puesta desde el portal vive en la carpeta privada, nunca en el repositorio ni en la base. */
@Injectable()
export class ClaveDisco {
  private readonly logger = new Logger(ClaveDisco.name);

  constructor(private readonly config: ConfigService) {}

  /** null = todavía no se puso ninguna desde el portal: vale la de config-mapa.js. */
  async leer(): Promise<string | null> {
    const carpeta = this.config.get<string>('fotosDir', '');
    if (!isAbsolute(carpeta)) return null;
    return readFile(join(carpeta, ARCHIVO), 'utf8').then((texto) => texto.trim() || null).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== 'ENOENT') this.logger.error(`No se pudo leer la clave del mapa: ${error.code ?? 'error'}`);
      return null;
    });
  }

  /** Entra en uso solo si `anotar` termina bien: no queda un cambio de clave sin su registro. */
  async guardar(clave: string, anotar: () => Promise<void>): Promise<void> {
    const carpeta = this.config.get<string>('fotosDir', '');
    if (!isAbsolute(carpeta)) throw new ServiceUnavailableException('El servidor aún no tiene su carpeta privada (FOTOS_DIR). Avisa a Sistemas.');
    const temporal = join(carpeta, `${ARCHIVO}.${randomUUID()}.tmp`);
    try {
      await mkdir(carpeta, { recursive: true });
      await writeFile(temporal, clave, { flush: true, mode: 0o600 });
      await anotar();
      await rename(temporal, join(carpeta, ARCHIVO));
    } catch (error) {
      await rm(temporal, { force: true }).catch(() => undefined);
      this.logger.error(`No se pudo guardar la clave del mapa: ${(error as NodeJS.ErrnoException).code ?? 'error'}`);
      throw new ServiceUnavailableException('No se pudo guardar la clave. Sigue la anterior.');
    }
  }
}
