import { Injectable, NotFoundException } from '@nestjs/common';

import type { Persona } from '../../../comun/tipos/persona';
import type { Contexto } from '../../auditoria/tipos/registro';
import { CarteraService } from '../../cartera/servicios/cartera.service';
import { PuntosService } from '../../puntosEntrega/servicios/puntos.service';
import { type ContactoGuardado, ContactosRepositorio, type DatosContacto } from '../tipos/contacto';

@Injectable()
export class ContactosService {
  constructor(private readonly cartera: CarteraService, private readonly puntos: PuntosService, private readonly contactos: ContactosRepositorio) {}

  async listar(yo: Persona, clienteId: number): Promise<ContactoGuardado[]> {
    await this.cartera.exigir(yo, clienteId);
    return this.contactos.deCliente(clienteId);
  }

  async crear(contexto: Contexto, clienteId: number, datos: DatosContacto): Promise<number> {
    await this.comprobar(contexto.yo, clienteId, datos);
    return this.contactos.crear(datos, { ...contexto, clienteId, operacion: 'CREAR', anteriores: null, nuevos: datos });
  }

  async actualizar(contexto: Contexto, clienteId: number, id: number, datos: DatosContacto): Promise<void> {
    await this.comprobar(contexto.yo, clienteId, datos);
    const anteriores = await this.contacto(clienteId, id);
    await this.contactos.actualizar(id, datos, { ...contexto, clienteId, operacion: 'MODIFICAR', anteriores, nuevos: datos });
  }

  async retirar(contexto: Contexto, clienteId: number, id: number): Promise<void> {
    await this.cartera.exigirEdicion(contexto.yo, clienteId);
    const anteriores = await this.contacto(clienteId, id);
    await this.contactos.retirar(id, { ...contexto, clienteId, operacion: 'RETIRAR', anteriores, nuevos: null });
  }

  private async comprobar(yo: Persona, clienteId: number, { puntoId }: DatosContacto): Promise<void> {
    if (puntoId === null) await this.cartera.exigirEdicion(yo, clienteId);
    else await this.puntos.editable(yo, clienteId, puntoId);
  }

  private async contacto(clienteId: number, id: number): Promise<ContactoGuardado> {
    const contacto = (await this.contactos.deCliente(clienteId)).find((item) => item.id === id);
    if (!contacto) throw new NotFoundException('El contacto ya no existe.');
    return contacto;
  }
}
