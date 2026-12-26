import { Body, Controller, Delete, Get, Param, Post, Put } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import type { Persona } from '../../../comun/tipos/persona';
import { parseId } from '../../../comun/validaciones/campos';
import { Yo } from '../../acceso/guardias/sesion.guard';
import { Guardado } from '../../auditoria/decoradores/guardado.decorator';
import type { Contexto } from '../../auditoria/tipos/registro';
import { ContactosService } from '../servicios/contactos.service';
import { parseContacto } from '../validaciones/contacto.validacion';

@ApiTags('contactos')
@Controller('clientes/:id/contactos')
export class ContactosController {
  constructor(private readonly contactos: ContactosService) {}

  @Get()
  @ApiOperation({ summary: 'Contactos del cliente' })
  async listar(@Yo() yo: Persona, @Param('id') id: string) { return { contactos: await this.contactos.listar(yo, parseId(id, 'El cliente')) }; }

  @Post()
  @ApiOperation({ summary: 'Registrar un contacto' })
  async crear(@Guardado() contexto: Contexto, @Param('id') id: string, @Body() body: unknown) {
    return { id: await this.contactos.crear(contexto, parseId(id, 'El cliente'), parseContacto(body)) };
  }

  @Put(':contacto')
  @ApiOperation({ summary: 'Actualizar un contacto' })
  async actualizar(@Guardado() contexto: Contexto, @Param('id') id: string, @Param('contacto') contacto: string, @Body() body: unknown) {
    await this.contactos.actualizar(contexto, parseId(id, 'El cliente'), parseId(contacto, 'El contacto'), parseContacto(body));
    return { success: true };
  }

  @Delete(':contacto')
  @ApiOperation({ summary: 'Retirar un contacto (conserva su historial)' })
  async retirar(@Guardado() contexto: Contexto, @Param('id') id: string, @Param('contacto') contacto: string) {
    await this.contactos.retirar(contexto, parseId(id, 'El cliente'), parseId(contacto, 'El contacto'));
    return { success: true };
  }
}
