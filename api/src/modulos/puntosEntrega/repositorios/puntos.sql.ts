import { ConflictException, Injectable } from '@nestjs/common';
import sql from 'mssql/msnodesqlv8';

import { DatabaseService } from '../../../baseDatos/database.service';
import { anotar, TransaccionCambios } from '../../auditoria/repositorios/transaccion-cambios';
import type { Registro } from '../../auditoria/tipos/registro';
import { type Apartado, apartadosDe } from '../utilidades/correccion';
import { type DatosPunto, type EstadoPunto, type PuntoGuardado, PuntosRepositorio } from '../tipos/punto';

/** Si queda sin principal, pasa a serlo el punto activo más antiguo. */
const ASEGURAR_PRINCIPAL = `
  IF NOT EXISTS (SELECT 1 FROM dbo.PuntosEntrega WHERE id_cliente = @cliente AND activo = 1 AND principal = 1)
    UPDATE dbo.PuntosEntrega SET principal = 1
    WHERE id_punto = (SELECT MIN(id_punto) FROM dbo.PuntosEntrega WHERE id_cliente = @cliente AND activo = 1);`;

@Injectable()
export class PuntosSql extends PuntosRepositorio {
  constructor(private readonly database: DatabaseService, private readonly cambios: TransaccionCambios) { super(); }

  /** Las observaciones llegan con el script 011; sin él todo lo demás sigue funcionando. */
  private conNotas(): Promise<boolean> { return this.database.tieneColumna('dbo.PuntosEntrega', 'notas'); }

  /** Los apartados por corregir llegan con el script 012; sin él, una corrección abre los tres. */
  private conApartados(): Promise<boolean> { return this.database.tieneColumna('dbo.PuntosEntrega', 'apartados'); }

  private async notasPara({ notas }: DatosPunto): Promise<boolean> {
    const hay = await this.conNotas();
    if (!hay && notas) throw new ConflictException('Las observaciones todavía no están activas: Sistemas debe ejecutar el script 011. Borra ese texto para guardar lo demás.');
    return hay;
  }

  async deCliente(clienteId: number): Promise<Omit<PuntoGuardado, 'evaluacion'>[]> {
    const { recordset } = await (await this.database.pool).request().input('cliente', sql.Int, clienteId).query<Omit<PuntoGuardado, 'version' | 'evaluacion' | 'apartados'> & { version: Buffer; apartados: string | null }>(`
      SELECT p.id_punto AS id, p.id_cliente AS clienteId, p.nombre, p.direccion, p.departamento, p.provincia, p.distrito, p.referencia, p.horario, ${await this.conNotas() ? 'p.notas' : 'CAST(NULL AS nvarchar(500)) AS notas'},
        p.latitud AS latitude, p.longitud AS longitude, p.latitud_google AS googleLatitude, p.longitud_google AS googleLongitude,
        p.direccion_marcador AS direccionMarcador, p.distrito_marcador AS distritoMarcador, p.principal, p.estado,
        (SELECT COUNT(*) FROM dbo.Fotos f WHERE f.id_punto = p.id_punto AND f.activo = 1) AS fotos,
        ${await this.conApartados() ? 'p.apartados' : 'CAST(NULL AS varchar(40)) AS apartados'}, p.observacion, p.modificado_utc AS modificado, u.nombre AS modificadoPor, p.version_fila AS version
      FROM dbo.PuntosEntrega p INNER JOIN dbo.Usuarios u ON u.id_usuario = p.modificado_por
      WHERE p.id_cliente = @cliente AND p.activo = 1 ORDER BY p.principal DESC, p.nombre, p.id_punto;`);
    return recordset.map((punto) => ({ ...punto, apartados: apartadosDe(punto.estado, punto.apartados), version: punto.version.toString('hex') }));
  }

  async crear(datos: DatosPunto, registro: Registro): Promise<number> {
    const notas = await this.notasPara(datos);
    return this.cambios.ejecutar(this.conPunto(await this.cambios.peticion(registro), datos, 'BORRADOR'), `
      IF @principal = 1 UPDATE dbo.PuntosEntrega SET principal = 0 WHERE id_cliente = @cliente AND principal = 1 AND activo = 1;
      INSERT INTO dbo.PuntosEntrega (id_cliente, nombre, direccion, departamento, provincia, distrito, referencia, horario, latitud, longitud,
        latitud_google, longitud_google, google_place_id, direccion_marcador, distrito_marcador, principal, estado${notas ? ', notas' : ''}, creado_por, modificado_por)
      VALUES (@cliente, @nombre, @direccion, @departamento, @provincia, @distrito, @referencia, @horario, @latNueva, @lonNueva,
        @latGoogle, @lonGoogle, @placeId, @direccionMarcador, @distritoMarcador, @principal, @estado${notas ? ', @notas' : ''}, @yo, @yo);
      SET @id = SCOPE_IDENTITY();${ASEGURAR_PRINCIPAL}${anotar({ punto: '@id' })}`);
  }

  async actualizar(id: number, version: Buffer, datos: DatosPunto, estado: EstadoPunto, registro: Registro): Promise<boolean> {
    const notas = await this.notasPara(datos);
    const peticion = this.conPunto(await this.cambios.peticion(registro), datos, estado).input('punto', sql.Int, id).input('version', sql.VarBinary(8), version);
    return (await this.cambios.ejecutar(peticion, `
      UPDATE dbo.PuntosEntrega SET nombre = @nombre, direccion = @direccion, departamento = @departamento, provincia = @provincia,
        distrito = @distrito, referencia = @referencia, horario = @horario${notas ? ', notas = @notas' : ''}, latitud = @latNueva, longitud = @lonNueva,
        latitud_google = @latGoogle, longitud_google = @lonGoogle, google_place_id = @placeId,
        direccion_marcador = @direccionMarcador, distrito_marcador = @distritoMarcador, estado = @estado,
        -- Si queda algo más por corregir, el pedido sigue a la vista
        observacion = CASE WHEN @estado = 'OBSERVADO' THEN observacion END, revisado_por = CASE WHEN @estado = 'OBSERVADO' THEN revisado_por END,
        revisado_utc = CASE WHEN @estado = 'OBSERVADO' THEN revisado_utc END, modificado_por = @yo, modificado_utc = sysutcdatetime()
      WHERE id_punto = @punto AND id_cliente = @cliente AND activo = 1 AND version_fila = @version;
      SET @id = CASE WHEN @@ROWCOUNT = 1 THEN @punto ELSE 0 END;
      IF @id > 0
      BEGIN
        IF @principal = 1
        BEGIN
          UPDATE dbo.PuntosEntrega SET principal = 0 WHERE id_cliente = @cliente AND principal = 1 AND activo = 1 AND id_punto <> @punto;
          UPDATE dbo.PuntosEntrega SET principal = 1 WHERE id_punto = @punto AND principal = 0;
        END;${anotar({ punto: '@punto' })}
      END;`)) > 0;
  }

  async retirar(id: number, registro: Registro): Promise<boolean> {
    return (await this.cambios.ejecutar((await this.cambios.peticion(registro)).input('punto', sql.Int, id), `
      UPDATE dbo.PuntosEntrega SET activo = 0, principal = 0, modificado_por = @yo, modificado_utc = sysutcdatetime()
      WHERE id_punto = @punto AND id_cliente = @cliente AND activo = 1;
      SET @id = CASE WHEN @@ROWCOUNT = 1 THEN @punto ELSE 0 END;
      IF @id > 0
      BEGIN${ASEGURAR_PRINCIPAL}${anotar({ punto: '@punto' })}
      END;`)) > 0;
  }

  async revisar(id: number, version: Buffer, valida: boolean, observacion: string | null, apartados: Apartado[], registro: Registro): Promise<boolean> {
    const detalle = await this.conApartados();
    const peticion = (await this.cambios.peticion(registro)).input('punto', sql.Int, id).input('version', sql.VarBinary(8), version)
      .input('estado', sql.VarChar(12), valida ? 'VALIDADO' : 'OBSERVADO').input('observacion', sql.NVarChar(500), observacion)
      .input('apartados', sql.VarChar(40), apartados.join(',') || null);
    return (await this.cambios.ejecutar(peticion, `
      UPDATE dbo.PuntosEntrega SET estado = @estado, observacion = @observacion${detalle ? ', apartados = @apartados' : ''}, revisado_por = @yo, revisado_utc = sysutcdatetime()
      WHERE id_punto = @punto AND id_cliente = @cliente AND activo = 1 AND latitud IS NOT NULL AND version_fila = @version;
      SET @id = CASE WHEN @@ROWCOUNT = 1 THEN @punto ELSE 0 END;
      IF @id > 0
      BEGIN${anotar({ punto: '@punto' })}
      END;`)) > 0;
  }

  async confirmar(id: number, version: Buffer, registro: Registro): Promise<boolean> {
    const peticion = (await this.cambios.peticion(registro)).input('punto', sql.Int, id).input('version', sql.VarBinary(8), version);
    return (await this.cambios.ejecutar(peticion, `
      UPDATE dbo.PuntosEntrega SET estado = 'CONFIRMADO', observacion = NULL, revisado_por = NULL, revisado_utc = NULL,
        modificado_por = @yo, modificado_utc = sysutcdatetime()
      WHERE id_punto = @punto AND id_cliente = @cliente AND activo = 1 AND latitud IS NOT NULL AND version_fila = @version
        AND EXISTS (SELECT 1 FROM dbo.Fotos f WHERE f.id_punto = @punto AND f.activo = 1);
      SET @id = CASE WHEN @@ROWCOUNT = 1 THEN @punto ELSE 0 END;
      IF @id > 0
      BEGIN${anotar({ punto: '@punto' })}
      END;`)) > 0;
  }

  private conPunto(peticion: sql.Request, datos: DatosPunto, estado: EstadoPunto): sql.Request {
    return peticion.input('nombre', sql.NVarChar(100), datos.nombre).input('direccion', sql.NVarChar(250), datos.direccion)
      .input('departamento', sql.NVarChar(60), datos.departamento).input('provincia', sql.NVarChar(60), datos.provincia)
      .input('distrito', sql.NVarChar(60), datos.distrito).input('referencia', sql.NVarChar(500), datos.referencia)
      .input('horario', sql.NVarChar(200), datos.horario).input('notas', sql.NVarChar(500), datos.notas).input('placeId', sql.VarChar(300), datos.google?.placeId ?? null)
      .input('direccionMarcador', sql.NVarChar(250), datos.marcador?.direccion ?? null).input('distritoMarcador', sql.NVarChar(60), datos.marcador?.distrito ?? null)
      .input('principal', sql.Bit, datos.principal).input('estado', sql.VarChar(12), estado);
  }
}
