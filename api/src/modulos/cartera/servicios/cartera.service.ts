import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';

import type { OrigenPeticion, Persona } from '../../../comun/tipos/persona';
import { type Acotado, CarteraRepositorio, type ConsultaCartera } from '../tipos/cartera';
import { puedeEditar } from '../utilidades/alcance';
import { excelDeClientes } from '../utilidades/excel';

/** Consultas de la cartera. Los demás módulos comprueban aquí si la persona llega a un cliente. */
@Injectable()
export class CarteraService {
  constructor(private readonly cartera: CarteraRepositorio) {}

  listar(yo: Persona, consulta: ConsultaCartera) { return this.cartera.listar(yo, consulta); }
  resumen(yo: Persona, acotado: Acotado) { return this.cartera.resumen(yo, acotado); }
  async supervisores(yo: Persona) { return { supervisores: await this.cartera.supervisores(yo) }; }
  async exportar(yo: Persona, consulta: ConsultaCartera, origen: OrigenPeticion): Promise<Buffer> {
    return excelDeClientes(await this.cartera.exportar(yo, consulta, origen));
  }
  async carteras(yo: Persona) { return { carteras: await this.cartera.carteras(yo) }; }

  /** Mismo mensaje si no existe o si es de otra cartera: no revela clientes ajenos. */
  async exigir(yo: Persona, clienteId: number): Promise<object> {
    const cliente = await this.cartera.cliente(yo, clienteId);
    if (!cliente) throw new NotFoundException('El cliente no está en tu cartera.');
    return cliente;
  }

  /** Además de verlo, su rol tiene que permitir registrar datos. */
  async exigirEdicion(yo: Persona, clienteId: number): Promise<void> {
    if (!puedeEditar(yo.rol)) throw new ForbiddenException('Tu rol no permite registrar datos del cliente.');
    await this.exigir(yo, clienteId);
  }
}
