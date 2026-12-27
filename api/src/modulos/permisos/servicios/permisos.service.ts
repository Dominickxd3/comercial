import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';

import type { OrigenPeticion, Permiso, Persona } from '../../../comun/tipos/persona';
import { aplicables, delRol, permisosDe } from '../../acceso/utilidades/permisos';
import { PermisosSql } from '../repositorios/permisos.sql';
import { describirCambio, excepcionesDe } from '../utilidades/cambios';

/** Qué ve y qué hace cada persona, además de lo que trae su rol. Administrar el portal no se delega: es solo del rol administrador. */
@Injectable()
export class PermisosService {
  constructor(private readonly datos: PermisosSql) {}

  async listar() {
    const [listo, personas] = await Promise.all([this.datos.listo(), this.datos.personas()]);
    return { listo, personas: personas.map(({ excepciones, ...persona }) => {
      const suyos = permisosDe(persona.rol, excepciones);
      return { ...persona, permisos: aplicables(persona.rol).map((id) => ({ id, activo: suyos.includes(id), delRol: delRol(persona.rol).includes(id) })) };
    }) };
  }

  async cambiar(yo: Persona, id: number, elegidos: Permiso[], origen: OrigenPeticion): Promise<void> {
    if (!await this.datos.listo()) throw new ConflictException('Para guardar permisos falta ejecutar el script 015 en la base.');
    const persona = (await this.datos.personas()).find((una) => una.id === id);
    if (!persona) throw new NotFoundException('Esa persona no tiene acceso al portal, o es administrador y ya puede todo.');
    const detalle = describirCambio(persona.rol, permisosDe(persona.rol, persona.excepciones), elegidos);
    if (detalle) await this.datos.guardar(id, excepcionesDe(persona.rol, elegidos), detalle, yo, origen);
  }
}
