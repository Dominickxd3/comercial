import { Injectable } from '@nestjs/common';

import type { OrigenPeticion, Persona } from '../../../comun/tipos/persona';
import { ClaveDisco } from '../repositorios/clave.disco';
import { ConsumoSql } from '../repositorios/consumo.sql';

@Injectable()
export class ClaveService {
  constructor(private readonly disco: ClaveDisco, private readonly consumo: ConsumoSql) {}

  async actual(): Promise<{ clave: string | null }> { return { clave: await this.disco.leer() }; }

  /** En la auditoría solo quedan los últimos 4 caracteres. */
  async cambiar(yo: Persona, clave: string, origen: OrigenPeticion): Promise<{ success: true }> {
    await this.disco.guardar(clave, () => this.consumo.anotarCambioDeClave(yo, `Termina en ${clave.slice(-4)}`, origen));
    return { success: true };
  }
}
