import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { isAbsolute, join } from 'node:path';
import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { FotosAlmacen } from '../tipos/foto';

/** Fotos en una carpeta privada del servidor; el nombre es el id, que ya viene validado. */
@Injectable()
export class FotosDisco extends FotosAlmacen {
  private readonly logger = new Logger(FotosDisco.name);

  constructor(private readonly config: ConfigService) { super(); }

  async guardar(id: string, contenido: Buffer): Promise<void> {
    const ruta = this.ruta(id);
    const temporal = `${ruta}.${randomUUID()}.tmp`;
    try {
      await mkdir(this.carpeta(), { recursive: true });
      await writeFile(temporal, contenido, { flush: true });
      await rename(temporal, ruta);
    } catch (error) {
      await rm(temporal, { force: true }).catch(() => undefined);
      this.logger.error(`No se pudo guardar una foto: ${(error as NodeJS.ErrnoException).code ?? 'error'}`);
      throw new ServiceUnavailableException('No se pudo guardar la foto. Intenta de nuevo.');
    }
  }

  async leer(id: string): Promise<Buffer | null> {
    return readFile(this.ruta(id)).catch((error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT') return null;
      throw error;
    });
  }

  async quitar(id: string): Promise<void> { await rm(this.ruta(id), { force: true }).catch(() => undefined); }

  private ruta(id: string): string { return join(this.carpeta(), `${id.toLowerCase()}.webp`); }

  private carpeta(): string {
    const carpeta = this.config.get<string>('fotosDir', '');
    if (isAbsolute(carpeta)) return carpeta;
    this.logger.error('Falta FOTOS_DIR (ruta completa) en la configuración.');
    throw new ServiceUnavailableException('El servidor aún no puede guardar fotos. Avisa a Sistemas.');
  }
}
