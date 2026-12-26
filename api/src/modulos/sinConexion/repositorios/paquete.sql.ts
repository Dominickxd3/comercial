import { Injectable } from '@nestjs/common';
import sql from 'mssql/msnodesqlv8';

import { DatabaseService } from '../../../baseDatos/database.service';
import type { Persona } from '../../../comun/tipos/persona';
import type { EstadoPunto } from '../../puntosEntrega/tipos/punto';
import { apartadosDe } from '../../puntosEntrega/utilidades/correccion';
import { alcance } from '../../cartera/utilidades/alcance';

/** Todo lo que la persona puede ver de su cartera, en una sola descarga, para abrirlo sin internet. */
@Injectable()
export class PaqueteSql {
  constructor(private readonly database: DatabaseService) {}

  async de(yo: Persona): Promise<object> {
    const notas = await this.database.tieneColumna('dbo.PuntosEntrega', 'notas') ? 'p.notas' : 'CAST(NULL AS nvarchar(500)) AS notas';
    const apartados = await this.database.tieneColumna('dbo.PuntosEntrega', 'apartados') ? 'p.apartados' : 'CAST(NULL AS varchar(40)) AS apartados';
    const suyos = `c.activo = 1 AND ${alcance(yo.rol, 'c')}`;
    const { recordsets } = await (await this.database.pool).request().input('yo', sql.Int, yo.id).query(`
      SELECT v.id_cliente AS id, v.nombre, COALESCE(v.codigo, v.ruc) AS documento, v.tipo, v.id_principal AS principalId, v.principal, v.cod_vendedor AS carteraCodigo, v.cartera, v.supervisor,
        v.puntos, v.fotos, v.contactos, v.es_nuevo AS nuevo, v.sin_punto AS sinPunto, v.por_confirmar AS porConfirmar, v.observado, v.sin_foto AS sinFoto,
        v.sin_contacto AS sinContacto, v.sin_principal AS sinPrincipal, v.completo, v.ultimo_cambio_utc AS ultimoCambio,
        c.direccion_guia AS direccionGuia, c.direccion_fiscal AS direccionFiscal, c.telefono1, c.telefono2, c.correo1, c.correo2,
        c.contacto1, c.contacto2, c.latitud_erp AS latitudErp, c.longitud_erp AS longitudErp
      FROM dbo.ClientesERP c INNER JOIN dbo.vw_ClientesCartera v ON v.id_cliente = c.id_cliente WHERE ${suyos} ORDER BY v.nombre, v.id_cliente;
      SELECT p.id_punto AS id, p.id_cliente AS clienteId, p.nombre, p.direccion, p.departamento, p.provincia, p.distrito, p.referencia, p.horario, ${notas},
        p.latitud AS latitude, p.longitud AS longitude, p.latitud_google AS googleLatitude, p.longitud_google AS googleLongitude,
        p.direccion_marcador AS direccionMarcador, p.distrito_marcador AS distritoMarcador, p.principal, p.estado, ${apartados}, p.observacion,
        (SELECT COUNT(*) FROM dbo.Fotos f WHERE f.id_punto = p.id_punto AND f.activo = 1) AS fotos,
        p.modificado_utc AS modificado, u.nombre AS modificadoPor, LOWER(CONVERT(varchar(16), CAST(p.version_fila AS binary(8)), 2)) AS version
      FROM dbo.PuntosEntrega p INNER JOIN dbo.ClientesERP c ON c.id_cliente = p.id_cliente INNER JOIN dbo.Usuarios u ON u.id_usuario = p.modificado_por
      WHERE p.activo = 1 AND ${suyos} ORDER BY p.principal DESC, p.nombre, p.id_punto;
      SELECT k.id_contacto AS id, k.id_cliente AS clienteId, k.id_punto AS puntoId, k.nombre, k.cargo, k.telefono, k.whatsapp, k.correo
      FROM dbo.Contactos k INNER JOIN dbo.ClientesERP c ON c.id_cliente = k.id_cliente WHERE k.activo = 1 AND ${suyos} ORDER BY k.nombre, k.id_contacto;
      SELECT f.id_foto AS id, f.id_punto AS puntoId, p.id_cliente AS clienteId, f.tipo, f.origen, f.subida_utc AS subida, u.nombre AS subidaPor
      FROM dbo.Fotos f INNER JOIN dbo.PuntosEntrega p ON p.id_punto = f.id_punto AND p.activo = 1 INNER JOIN dbo.ClientesERP c ON c.id_cliente = p.id_cliente
      INNER JOIN dbo.Usuarios u ON u.id_usuario = f.subida_por WHERE f.activo = 1 AND ${suyos} ORDER BY f.subida_utc;`) as unknown as { recordsets: object[][] };
    const [clientes, puntos, contactos, fotos] = recordsets;
    return { clientes, contactos, fotos, puntos: (puntos as { estado: EstadoPunto; apartados: string | null }[]).map((punto) => ({ ...punto, apartados: apartadosDe(punto.estado, punto.apartados) })) };
  }
}
