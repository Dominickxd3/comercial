import { Body, Controller, Get, HttpCode, Post, Put } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import type { OrigenPeticion, Persona } from '../../../comun/tipos/persona';
import { Origen, SoloRoles, Yo } from '../../acceso/guardias/sesion.guard';
import { ClaveService } from '../servicios/clave.service';
import { ConsumoService } from '../servicios/consumo.service';
import { parseClave, parseConsulta } from '../validaciones/consumo.validacion';

@ApiTags('consumo-mapas')
@Controller()
export class ConsumoController {
  constructor(private readonly consumo: ConsumoService, private readonly clave: ClaveService) {}

  @Post('consumo-mapas')
  @HttpCode(200)
  @ApiOperation({ summary: 'Anota una consulta hecha a Google Maps desde el navegador' })
  sumar(@Body() cuerpo: unknown) { return this.consumo.sumar(parseConsulta(cuerpo)); }

  @Get('administracion/consumo-mapas')
  @SoloRoles('ADMIN')
  @ApiOperation({ summary: 'Consumo de Google Maps de hoy, del mes y por día' })
  resumen() { return this.consumo.resumen(); }

  @Get('administracion/consumo-mapas/aviso')
  @SoloRoles('ADMIN')
  @ApiOperation({ summary: 'Si la cuota de Google está por acabarse o ya se acabó' })
  aviso() { return this.consumo.aviso(); }

  @Get('consumo-mapas/clave')
  @ApiOperation({ summary: 'Clave con la que el navegador abre el mapa. null: la de config-mapa.js' })
  actual() { return this.clave.actual(); }

  @Put('administracion/consumo-mapas/clave')
  @SoloRoles('ADMIN')
  @ApiOperation({ summary: 'Cambiar la clave de Google Maps' })
  cambiar(@Yo() yo: Persona, @Body() cuerpo: unknown, @Origen() origen: OrigenPeticion) { return this.clave.cambiar(yo, parseClave(cuerpo), origen); }
}
