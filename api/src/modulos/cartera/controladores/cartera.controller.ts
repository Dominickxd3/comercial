import { Controller, Get, Header, Param, Query, StreamableFile } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';

import type { OrigenPeticion, Persona } from '../../../comun/tipos/persona';
import { parseId } from '../../../comun/validaciones/campos';
import { Origen, Requiere, Yo } from '../../acceso/guardias/sesion.guard';
import { CarteraService } from '../servicios/cartera.service';
import { parseAcotado, parseCartera } from '../validaciones/cartera.validacion';

@ApiTags('cartera')
@Controller()
export class CarteraController {
  constructor(private readonly cartera: CarteraService) {}

  @Get('resumen')
  @ApiOperation({ summary: 'Conteos de pendientes de mis carteras o de una de ellas' })
  resumen(@Yo() yo: Persona, @Query() query: Record<string, unknown>) { return this.cartera.resumen(yo, parseAcotado(query)); }

  @Get('carteras')
  @ApiOperation({ summary: 'Mis carteras con su número de clientes' })
  carteras(@Yo() yo: Persona) { return this.cartera.carteras(yo); }

  @Get('clientes')
  @ApiOperation({ summary: 'Clientes de mis carteras, o de una de ellas, por orden alfabético' })
  clientes(@Yo() yo: Persona, @Query() query: Record<string, unknown>) { return this.cartera.listar(yo, parseCartera(query)); }

  @Get('supervisores')
  @ApiOperation({ summary: 'Supervisores de los clientes que alcanza la persona' })
  supervisores(@Yo() yo: Persona) { return this.cartera.supervisores(yo); }

  @Get('exportacion/clientes')
  @Requiere('XLS_CLIENTES')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Header('Content-Disposition', 'attachment; filename="clientes.xlsx"')
  @ApiOperation({ summary: 'Excel con los clientes filtrados. Cada persona exporta solo lo que puede ver' })
  async exportar(@Yo() yo: Persona, @Query() query: Record<string, unknown>, @Origen() origen: OrigenPeticion) {
    return new StreamableFile(await this.cartera.exportar(yo, parseCartera(query), origen),
      { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }

  @Get('clientes/:id')
  @ApiOperation({ summary: 'Datos de un cliente' })
  cliente(@Yo() yo: Persona, @Param('id') id: string) { return this.cartera.exigir(yo, parseId(id, 'El cliente')); }
}
