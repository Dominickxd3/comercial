import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';

import type { Permiso, Persona } from '../../../comun/tipos/persona';
import type { Contexto } from '../../auditoria/tipos/registro';
import { CarteraService } from '../../cartera/servicios/cartera.service';
import { PuntosService } from '../../puntosEntrega/servicios/puntos.service';
import { cerrado, contactosCompletos } from '../../puntosEntrega/utilidades/correccion';
import { type ContactoGuardado, ContactosRepositorio, type DatosContacto } from '../tipos/contacto';

@Injectable()
export class ContactosService {
  constructor(private readonly cartera: CarteraService, private readonly puntos: PuntosService, private readonly contactos: ContactosRepositorio) {}

  async listar(yo: Persona, clienteId: number): Promise<ContactoGuardado[]> {
    await this.cartera.exigir(yo, clienteId);
    return this.contactos.deCliente(clienteId);
  }

  async crear(contexto: Contexto, clienteId: number, datos: DatosContacto): Promise<number> {
    await this.comprobar(contexto.yo, clienteId, datos, 'CONT_CREAR');
    const puntos = await this.puntos.listar(contexto.yo, clienteId);
    if (!puntos.some(({ fotos }) => fotos > 0)) throw new ConflictException('Primero agrega la foto del cliente: sin ella no se pueden guardar los contactos.');
    if (contactosCompletos(contexto.yo.rol, puntos, await this.contactos.deCliente(clienteId), datos.puntoId)) {
      throw new ConflictException('El contacto ya está guardado. Solo se puede agregar otro cuando te pidan corregir los contactos.');
    }
    return this.contactos.crear(datos, { ...contexto, clienteId, operacion: 'CREAR', anteriores: null, nuevos: datos });
  }

  async actualizar(contexto: Contexto, clienteId: number, id: number, datos: DatosContacto): Promise<void> {
    await this.comprobar(contexto.yo, clienteId, datos, 'CONT_CAMBIAR');
    const anteriores = await this.contacto(clienteId, id);
    await this.exigirAbierto(contexto.yo, anteriores);
    await this.contactos.actualizar(id, datos, { ...contexto, clienteId, operacion: 'MODIFICAR', anteriores, nuevos: datos });
  }

  async retirar(contexto: Contexto, clienteId: number, id: number): Promise<void> {
    await this.cartera.exigirEdicion(contexto.yo, clienteId, 'CONT_QUITAR');
    const anteriores = await this.contacto(clienteId, id);
    await this.exigirAbierto(contexto.yo, anteriores);
    await this.contactos.retirar(id, { ...contexto, clienteId, operacion: 'RETIRAR', anteriores, nuevos: null });
  }

  private async comprobar(yo: Persona, clienteId: number, { puntoId }: DatosContacto, permiso: Permiso): Promise<void> {
    if (puntoId === null) await this.cartera.exigirEdicion(yo, clienteId, permiso);
    else await this.puntos.editable(yo, clienteId, puntoId, permiso);
  }

  private async exigirAbierto(yo: Persona, { clienteId, puntoId }: ContactoGuardado): Promise<void> {
    const puntos = (await this.puntos.listar(yo, clienteId)).filter(({ id }) => puntoId === null || id === puntoId);
    if (cerrado(yo.rol, 'contactos', puntos)) throw new ConflictException('Este contacto ya está guardado. Solo se puede cambiar cuando te pidan corregir los contactos.');
  }

  private async contacto(clienteId: number, id: number): Promise<ContactoGuardado> {
    const contacto = (await this.contactos.deCliente(clienteId)).find((item) => item.id === id);
    if (!contacto) throw new NotFoundException('El contacto ya no existe.');
    return contacto;
  }
}
