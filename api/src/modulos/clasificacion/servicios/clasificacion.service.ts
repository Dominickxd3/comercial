import { ConflictException, Injectable } from '@nestjs/common';

import type { Persona } from '../../../comun/tipos/persona';
import type { Contexto } from '../../auditoria/tipos/registro';
import { CarteraService } from '../../cartera/servicios/cartera.service';
import { ContactosService } from '../../contactos/servicios/contactos.service';
import { PuntosService } from '../../puntosEntrega/servicios/puntos.service';
import { type Cambio, type Clasificacion, ClasificacionRepositorio } from '../tipos/clasificacion';
import { clasificacionCerrada, impedimento } from '../utilidades/regla-clasificacion';

/** Directo, tercero o principal. El ERP da el valor inicial; lo que se elige aquí manda y no se escribe en el ERP. */
@Injectable()
export class ClasificacionService {
  constructor(private readonly cartera: CarteraService, private readonly puntos: PuntosService, private readonly contactos: ContactosService,
    private readonly datos: ClasificacionRepositorio) {}

  async de(yo: Persona, clienteId: number): Promise<Clasificacion> {
    await this.cartera.exigir(yo, clienteId);
    return this.datos.de(yo, clienteId);
  }

  principales(yo: Persona, texto: string) { return this.datos.principales(yo, texto); }

  async cambiar(contexto: Contexto, clienteId: number, cambio: Cambio): Promise<void> {
    await this.cartera.exigirEdicion(contexto.yo, clienteId, 'CLASIFICAR');
    const [antes, puntos, contactos] = await Promise.all([this.datos.de(contexto.yo, clienteId), this.puntos.listar(contexto.yo, clienteId), this.contactos.listar(contexto.yo, clienteId)]);
    if (clasificacionCerrada(contexto.yo.rol, antes, puntos, contactos.length)) {
      throw new ConflictException('La clasificación ya está guardada. Si hay que cambiarla, pídeselo a tu supervisor.');
    }
    const principal = cambio.principalId === null ? null : await this.cartera.exigir(contexto.yo, cambio.principalId) as { nombre: string; tipo: string };
    const motivo = impedimento(clienteId, cambio, antes, principal?.tipo ?? null);
    if (motivo) throw new ConflictException(motivo);
    if (antes.portal && antes.tipo === cambio.tipo && (antes.principal?.id ?? null) === cambio.principalId) return;
    await this.datos.guardar(cambio, {
      ...contexto, clienteId, operacion: 'MODIFICAR',
      anteriores: { clasificacion: antes.tipo, clientePrincipal: antes.principal?.nombre ?? null },
      nuevos: { clasificacion: cambio.tipo, clientePrincipal: principal?.nombre ?? null },
    });
  }
}
