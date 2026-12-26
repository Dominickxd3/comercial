import { Injectable } from '@nestjs/common';
import sql from 'mssql/msnodesqlv8';

import { DatabaseService } from '../../../baseDatos/database.service';
import type { OrigenPeticion, Persona, Rol } from '../../../comun/tipos/persona';
import { type Acotado, CarteraRepositorio, SIN_CARTERA, type ConsultaCartera, type FilaExcel, type FiltroCartera } from '../tipos/cartera';
import { alcance, enCartera } from '../utilidades/alcance';

const POR_PAGINA = 50;

const FILTRO: Record<Exclude<FiltroCartera, 'duplicados'>, string> = {
  todos: '1 = 1',
  pendientes: 'v.completo = 0',
  nuevos: 'v.es_nuevo = 1',
  sin_punto: 'v.sin_punto = 1',
  sin_foto: 'v.sin_foto = 1',
  sin_contacto: 'v.sin_contacto = 1',
  observados: 'v.observado = 1',
  sin_clasificar: "v.tipo = 'SIN_CLASIFICAR'",
  sin_principal: 'v.sin_principal = 1',
  por_validar: `EXISTS (SELECT 1 FROM dbo.PuntosEntrega q WHERE q.id_cliente = v.id_cliente AND q.activo = 1 AND q.estado = 'CONFIRMADO')`,
  sin_actividad: 'v.ultimo_cambio_utc IS NULL',
  // Se empezó a registrar y no se terminó
  incompletos: 'v.completo = 0 AND v.ultimo_cambio_utc IS NOT NULL',
  completos: 'v.completo = 1',
};

/** Mismo documento que otro cliente que la persona también puede ver. Solo se señala: aquí no se fusiona nada. */
const duplicado = (rol: Rol): string => `v.ruc LIKE '%[^0]%' AND LEN(v.ruc) >= 8 AND EXISTS (
  SELECT 1 FROM dbo.ClientesERP d WHERE d.ruc = v.ruc AND d.activo = 1 AND d.id_cliente <> v.id_cliente AND ${alcance(rol, 'd')})`;
/** Las que le marcó el ERP, o las que se le dieron en el portal. */
const DE_VENDEDOR = `(EXISTS (SELECT 1 FROM dbo.UsuariosERPCarteras w WHERE w.cuenta = @vendedor AND w.cod_cartera = v.cod_vendedor)
  OR EXISTS (SELECT 1 FROM dbo.UsuarioCarteras w INNER JOIN dbo.Usuarios u ON u.id_usuario = w.id_usuario
    WHERE u.cuenta = @vendedor AND w.hasta_utc IS NULL AND w.cod_cartera = v.cod_vendedor))`;
const DE_TIPO = '(@tipo IS NULL OR v.tipo = @tipo)';

@Injectable()
export class CarteraSql extends CarteraRepositorio {
  constructor(private readonly database: DatabaseService) { super(); }

  async listar(yo: Persona, consulta: ConsultaCartera): Promise<{ total: number; clientes: object[] }> {
    const peticion = await this.peticion(yo);
    const donde = this.donde(peticion, yo, consulta);
    const { recordset } = await peticion.input('desde', sql.Int, (consulta.pagina - 1) * POR_PAGINA).query<{ total: number }>(`
      SELECT COUNT(*) OVER () AS total, v.id_cliente AS id, v.nombre, COALESCE(v.codigo, v.ruc) AS documento, v.tipo, v.principal, v.cartera, v.puntos, v.fotos, v.contactos,
        v.es_nuevo AS nuevo, v.sin_punto AS sinPunto, v.por_confirmar AS porConfirmar, v.observado, v.sin_foto AS sinFoto,
        v.sin_contacto AS sinContacto, v.sin_principal AS sinPrincipal, v.completo, v.ultimo_cambio_utc AS ultimoCambio
      FROM dbo.vw_ClientesCartera v WHERE ${donde}
      ORDER BY ${consulta.filtro === 'duplicados' ? 'v.ruc, ' : ''}v.nombre, v.id_cliente OFFSET @desde ROWS FETCH NEXT ${POR_PAGINA} ROWS ONLY;`);
    return { total: recordset[0]?.total ?? 0, clientes: recordset.map(({ total: _total, ...cliente }) => cliente) };
  }

  async exportar(yo: Persona, consulta: ConsultaCartera, origen: OrigenPeticion): Promise<FilaExcel[]> {
    const peticion = await this.peticion(yo);
    const donde = this.donde(peticion, yo, consulta);
    const { recordset } = await peticion.input('cuenta', sql.VarChar(150), yo.cuenta).input('sesion', sql.UniqueIdentifier, yo.sesion)
      .input('ip', sql.VarChar(45), origen.ip).input('navegador', sql.NVarChar(300), origen.navegador).query<FilaExcel>(`
        SET NOCOUNT ON;
        SELECT v.nombre, COALESCE(v.codigo, v.ruc) AS documento, v.tipo, v.principal, v.cartera, v.supervisor, v.puntos, v.fotos, v.contactos, v.sin_punto AS sinPunto,
          v.sin_foto AS sinFoto, v.sin_contacto AS sinContacto, v.completo, v.ultimo_cambio_utc AS ultimoCambio
        FROM dbo.vw_ClientesCartera v WHERE ${donde} ORDER BY v.nombre, v.id_cliente;
        DECLARE @filas int = @@ROWCOUNT;
        INSERT INTO dbo.Auditoria (accion, cuenta, id_usuario, id_sesion, detalle, ip, navegador)
        VALUES ('EXPORTACION', @cuenta, @yo, @sesion, CAST(@filas AS nvarchar(10)) + N' clientes', @ip, @navegador);`);
    return recordset;
  }

  async resumen(yo: Persona, acotado: Acotado): Promise<object> {
    const peticion = await this.peticion(yo);
    const donde = this.donde(peticion, yo, acotado);
    const cuenta = (filtro: keyof typeof FILTRO) => `ISNULL(SUM(CASE WHEN ${FILTRO[filtro]} THEN 1 ELSE 0 END), 0) AS ${filtro}`;
    const { recordsets } = await peticion.query(`
      SELECT COUNT(*) AS todos, ${(['pendientes', 'nuevos', 'sin_punto', 'sin_foto', 'sin_contacto', 'observados', 'sin_clasificar', 'sin_principal',
        'sin_actividad', 'incompletos', 'completos'] as const).map(cuenta).join(', ')}
      FROM dbo.vw_ClientesCartera v WHERE ${donde};
      SELECT COUNT(DISTINCT v.id_cliente) AS por_validar
      FROM dbo.vw_ClientesCartera v INNER JOIN dbo.PuntosEntrega q ON q.id_cliente = v.id_cliente AND q.activo = 1 AND q.estado = 'CONFIRMADO'
      WHERE ${donde};
      SELECT COUNT(*) AS duplicados FROM dbo.vw_ClientesCartera v WHERE ${donde} AND ${duplicado(yo.rol)};
      SELECT MAX(fin_utc) AS sincronizado FROM dbo.Sincronizaciones WHERE estado = 'CORRECTA';`) as unknown as { recordsets: object[][] };
    const [[conteos], [validar], [repetidos], [copia]] = recordsets;
    return { conteos: { ...conteos, ...validar, ...repetidos }, ...copia };
  }

  async supervisores(yo: Persona): Promise<{ codigo: string; nombre: string }[]> {
    return (await (await this.peticion(yo)).query<{ codigo: string; nombre: string }>(`
      SELECT DISTINCT c.cod_supervisor AS codigo, s.nombre FROM dbo.ClientesERP c INNER JOIN dbo.CarterasERP s ON s.cod_cartera = c.cod_supervisor
      WHERE c.activo = 1 AND ${alcance(yo.rol, 'c')} ORDER BY s.nombre;`)).recordset;
  }

  async carteras(yo: Persona): Promise<object[]> {
    const { recordset } = await (await this.peticion(yo)).query<object>(`
      SELECT t.codigo, t.nombre, t.clientes, t.nuevos, t.completos FROM (
        SELECT ISNULL(v.cod_vendedor, '${SIN_CARTERA}') AS codigo, v.cartera AS nombre, COUNT(*) AS clientes,
          SUM(CASE WHEN v.es_nuevo = 1 THEN 1 ELSE 0 END) AS nuevos, SUM(CASE WHEN v.completo = 1 THEN 1 ELSE 0 END) AS completos
        FROM dbo.vw_ClientesCartera v WHERE ${alcance(yo.rol, 'v')} GROUP BY v.cod_vendedor, v.cartera) t
      ORDER BY CASE WHEN t.nombre IS NULL THEN 1 ELSE 0 END, t.nombre, t.codigo;`);
    return recordset;
  }

  async cliente(yo: Persona, clienteId: number): Promise<object | null> {
    const { recordset } = await (await this.peticion(yo)).input('cliente', sql.Int, clienteId).query<object>(`
      SELECT c.id_cliente AS id, c.nombre, COALESCE(c.codigo, c.ruc) AS documento, v.tipo, v.cartera, v.supervisor, v.id_principal AS principalId, v.principal, v.es_nuevo AS nuevo, v.completo,
        c.direccion_guia AS direccionGuia, c.direccion_fiscal AS direccionFiscal, c.telefono1, c.telefono2, c.correo1, c.correo2,
        c.contacto1, c.contacto2, c.latitud_erp AS latitudErp, c.longitud_erp AS longitudErp
      FROM dbo.ClientesERP c INNER JOIN dbo.vw_ClientesCartera v ON v.id_cliente = c.id_cliente
      WHERE c.id_cliente = @cliente AND ${alcance(yo.rol, 'c')};`);
    return recordset[0] ?? null;
  }

  /** Condición con el alcance de la persona y todo lo que pidió. Los valores viajan siempre como parámetros. */
  private donde(peticion: sql.Request, yo: Persona, consulta: Acotado & Partial<Pick<ConsultaCartera, 'filtro' | 'texto'>>): string {
    const { cartera, tipo, supervisor, vendedor, principal, filtro = 'todos', texto = '' } = consulta;
    peticion.input('cartera', sql.VarChar(3), cartera).input('tipo', sql.VarChar(14), tipo).input('supervisor', sql.VarChar(3), supervisor)
      .input('vendedor', sql.VarChar(150), vendedor).input('principal', sql.Int, principal);
    // Solo letras y números, y el símbolo con que termina un documento («40000001=»): así ningún comodín de LIKE llega desde la búsqueda
    const palabras = (texto.match(/\d{6,}[=*/.+-](?=\s|$)|[\p{L}\p{N}]+/gu) ?? []).slice(0, 6);
    return [
      alcance(yo.rol, 'v'), enCartera(cartera, 'v'), DE_TIPO, '(@supervisor IS NULL OR v.cod_supervisor = @supervisor)',
      '(@principal IS NULL OR v.id_principal = @principal)', vendedor === null ? '1 = 1' : DE_VENDEDOR,
      filtro === 'duplicados' ? duplicado(yo.rol) : FILTRO[filtro],
      ...palabras.map((palabra, i) => {
        peticion.input(`palabra${i}`, sql.NVarChar(110), `%${palabra}%`);
        return `(v.nombre COLLATE Latin1_General_CI_AI LIKE @palabra${i} OR v.codigo LIKE @palabra${i} OR v.ruc LIKE @palabra${i})`;
      }),
    ].join(' AND ');
  }

  private async peticion(yo?: Persona): Promise<sql.Request> {
    const peticion = (await this.database.pool).request();
    return yo ? peticion.input('yo', sql.Int, yo.id) : peticion;
  }
}
