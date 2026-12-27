import { randomUUID } from 'node:crypto';
import { access, mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, join } from 'node:path';
import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { type ArchivoFoto, FotosAlmacen } from '../tipos/foto';
import { archivoFoto, carpetaDia, nombreCarpeta } from '../utilidades/ruta-archivo';

/** Dentro de la carpeta del cliente; lo que se agregue después (contratos, guías) irá en otra al lado. */
const FOTOS = 'Fotos';
const codigo = (error: unknown): string => (error as NodeJS.ErrnoException).code ?? 'error';

/** Fotos en la carpeta de archivos, ordenadas en año, mes, día y cliente. Las guardadas antes siguen en la carpeta privada con su id. */
@Injectable()
export class FotosDisco extends FotosAlmacen {
  private readonly logger = new Logger(FotosDisco.name);

  constructor(private readonly config: ConfigService) { super(); }

  async guardar(foto: ArchivoFoto, contenido: Buffer): Promise<void> {
    const base = this.base();
    const ruta = this.ruta(base, foto);
    const temporal = `${ruta}.${randomUUID()}.tmp`;
    try {
      // Si la carpeta compartida no responde se avisa; no se crea otra en su lugar
      if (this.compartida()) await access(base);
      await mkdir(dirname(ruta), { recursive: true });
      await writeFile(temporal, contenido, { flush: true });
      await rename(temporal, ruta);
    } catch (error) {
      await rm(temporal, { force: true }).catch(() => undefined);
      this.logger.error(`No se pudo guardar una foto: ${codigo(error)}`);
      throw new ServiceUnavailableException('No se pudo guardar la foto: la carpeta de archivos no responde. Intenta de nuevo.');
    }
  }

  async leer(foto: ArchivoFoto): Promise<Buffer | null> {
    const base = this.base();
    return await this.abrir(this.ruta(base, foto)) ?? await this.buscar(base, foto) ?? await this.antigua(foto.id);
  }

  async quitar(foto: ArchivoFoto): Promise<void> { await rm(this.ruta(this.base(), foto), { force: true }).catch(() => undefined); }

  private async abrir(ruta: string): Promise<Buffer | null> {
    return readFile(ruta).catch((error: unknown) => {
      if (codigo(error) !== 'ENOENT') this.logger.error(`No se pudo leer una foto: ${codigo(error)}`);
      return null;
    });
  }

  /** El cliente cambió de nombre en el ERP: su foto sigue en el mismo día, en la carpeta con el nombre anterior. */
  private async buscar(base: string, foto: ArchivoFoto): Promise<Buffer | null> {
    const dia = join(base, ...carpetaDia(foto.subida));
    for (const cliente of await readdir(dia).catch(() => [])) {
      const imagen = await this.abrir(join(dia, cliente, FOTOS, archivoFoto(foto)));
      if (imagen) return imagen;
    }
    return null;
  }

  private async antigua(id: string): Promise<Buffer | null> {
    const privada = this.config.get<string>('fotosDir', '');
    return isAbsolute(privada) ? this.abrir(join(privada, `${id.toLowerCase()}.webp`)) : null;
  }

  private ruta(base: string, foto: ArchivoFoto): string { return join(base, ...carpetaDia(foto.subida), nombreCarpeta(foto.cliente), FOTOS, archivoFoto(foto)); }

  private compartida(): string { return this.config.get<string>('archivosDir', ''); }

  private base(): string {
    const carpeta = this.compartida() || this.config.get<string>('fotosDir', '');
    if (isAbsolute(carpeta)) return carpeta;
    this.logger.error('Falta ARCHIVOS_DIR o FOTOS_DIR (ruta completa) en la configuración.');
    throw new ServiceUnavailableException('El servidor aún no puede guardar fotos. Avisa a Sistemas.');
  }
}
