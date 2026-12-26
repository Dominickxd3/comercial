import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, open, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { AnalizadorFotos, type Analisis } from '../tipos/foto';

const ESPERA_MS = 25_000;
/** Códigos con que Windows niega un archivo que su antivirus acaba de bloquear. */
const BLOQUEADO = new Set(['ENOENT', 'EPERM', 'EACCES', 'UNKNOWN']);

/** Pasa el archivo original por Microsoft Defender en una carpeta privada y lo borra: nunca se guarda tal como llegó. */
@Injectable()
export class AnalizadorDefender extends AnalizadorFotos {
  private readonly log = new Logger('AnalisisFotos');
  private readonly programa = join(process.env.ProgramFiles ?? 'C:\\Program Files', 'Windows Defender', 'MpCmdRun.exe');
  private readonly disponible = process.platform === 'win32' && existsSync(this.programa);

  constructor(private readonly config: ConfigService) {
    super();
    if (!this.disponible) this.log.warn('Este equipo no tiene Microsoft Defender: las fotos se rearman, pero no pasan por antivirus.');
  }

  async analizar(contenido: Buffer): Promise<Analisis> {
    const base = this.config.get<string>('fotosDir', '');
    if (!this.disponible || !base) return 'SIN_ANTIVIRUS';
    const carpeta = join(base, 'por-analizar');
    const ruta = join(carpeta, `${randomUUID()}.bin`);
    try {
      await mkdir(carpeta, { recursive: true });
      await writeFile(ruta, contenido);
      // La protección en tiempo real puede retirarlo apenas se escribe
      try { await (await open(ruta, 'r')).close(); } catch (error) { if (BLOQUEADO.has((error as NodeJS.ErrnoException).code ?? '')) return 'INFECTADA'; throw error; }
      return await this.ejecutar(ruta);
    } catch (error) {
      this.log.warn(`No se pudo pasar el antivirus: ${(error as NodeJS.ErrnoException).code ?? 'error'}`);
      return 'SIN_ANTIVIRUS';
    } finally {
      await rm(ruta, { force: true }).catch(() => undefined);
    }
  }

  private ejecutar(ruta: string): Promise<Analisis> {
    return new Promise((resolve) => {
      execFile(this.programa, ['-Scan', '-ScanType', '3', '-File', ruta, '-DisableRemediation'], { timeout: ESPERA_MS, windowsHide: true }, (error, salida) => {
        if (!error) return resolve('LIMPIA');
        // Defender devuelve 2 tanto si encontró algo como si falló: se distingue por lo que dice
        if (/^\s*Threat\s|found [1-9]\d* threats?/im.test(salida)) return resolve('INFECTADA');
        this.log.warn(`Defender no terminó el análisis (código ${String(error.code)}).`);
        resolve('SIN_ANTIVIRUS');
      });
    });
  }
}
