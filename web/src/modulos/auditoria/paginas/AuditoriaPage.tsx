import { Button } from 'primereact/button';

import { useDatos } from '../../../compartido/api/useDatos';
import { cuenta, fechaHora } from '../../../compartido/formato/fechas';
import { consulta, useFiltros } from '../../../compartido/navegacion/useFiltros';
import { BotonExcel } from '../../../compartido/plantilla/BotonExcel';
import { Buscar } from '../../../compartido/plantilla/Buscar';
import { Elegir } from '../../../compartido/plantilla/Elegir';
import { Cargando, ErrorCarga, Vacio } from '../../../compartido/plantilla/Estados';
import { Paginas } from '../../../compartido/plantilla/Paginas';
import type { Persona } from '../../administracion/servicios/tipos';
import { useTiempoReal } from '../../tiempoReal/contexto/TiempoRealContext';
import { TablaActividad } from '../componentes/TablaActividad';
import type { Actividad } from '../utilidades/eventos';

const POR_PAGINA = 25;
const GRUPOS = [
  ['TODOS', 'Todos'], ['INGRESOS', 'Ingresos y salidas'], ['UBICACIONES', 'Ubicaciones'], ['FOTOS', 'Fotografías'], ['CONTACTOS', 'Contactos'],
  ['CLASIFICACION', 'Clasificación'], ['REVISIONES', 'Aprobaciones y observaciones'], ['PERMISOS', 'Permisos'], ['RECHAZOS', 'Ingresos fallidos'],
] as const;
const INICIAL = { grupo: 'TODOS', buscar: '', desde: '', hasta: '', usuario: '', cliente: '', pagina: 1 };
const HORA = new Intl.DateTimeFormat('es-PE', { hour: '2-digit', minute: '2-digit' });

export function AuditoriaPage() {
  const { presentes } = useTiempoReal();
  const [filtros, cambiar] = useFiltros(INICIAL);
  const filtrar = (cambio: Partial<typeof INICIAL>) => cambiar({ pagina: 1, ...cambio });
  const resumen = useDatos<{ autorizados: number; retirados: number; eventos: number }>('/administracion/actividad/resumen');
  const personas = useDatos<{ usuarios: Persona[] }>('/administracion/usuarios').datos?.usuarios ?? [];
  const { pagina, ...sinPagina } = filtros;
  const lista = useDatos<{ total: number; filas: Actividad[] }>(`/administracion/actividad?${consulta(filtros)}`);
  const conFiltro = Object.entries(sinPagina).some(([clave, valor]) => valor !== INICIAL[clave as keyof typeof INICIAL]);

  return (
    <div className="modulo">
      <header className="modulo__titulo">
        <div><h1>Auditoría de actividad</h1><p>Quién hizo qué, cuándo, desde dónde y qué cambió. Nada de esto se puede borrar.</p></div>
        <BotonExcel ruta={`/administracion/actividad/excel?${consulta(sinPagina)}`} nombre="auditoria.xlsx" />
      </header>
      {resumen.datos && (
        <div className="indicadores">
          <div className="indicador"><span>Autorizados</span><strong>{resumen.datos.autorizados.toLocaleString('es-PE')}</strong></div>
          <div className="indicador"><span>Bloqueados</span><strong>{resumen.datos.retirados.toLocaleString('es-PE')}</strong></div>
          <div className="indicador"><span>Eventos registrados</span><strong>{resumen.datos.eventos.toLocaleString('es-PE')}</strong></div>
        </div>
      )}
      <section className="seccion">
        <h2>En la web ahora ({presentes.length})</h2>
        {presentes.length === 0 ? <p className="modulo__nota">Nadie conectado en este momento.</p>
          : <ul className="presentes">{presentes.map(({ nombre, desde }) => <li key={`${nombre}${desde}`} className="en-linea">{nombre} <small>desde las {HORA.format(new Date(desde))}</small></li>)}</ul>}
      </section>
      <section className="seccion">
        <h2>Historial de actividad</h2>
        <div className="modulo__barra">
          <Buscar valor={filtros.buscar} texto="Buscar usuario, cliente, IP o evento" alBuscar={(buscar) => filtrar({ buscar })} />
          <Elegir value={filtros.usuario} aria-label="Usuario" filter filterPlaceholder="Buscar persona" panelClassName="lista-carteras" onChange={({ value }) => filtrar({ usuario: value as string })}
            options={[{ value: '', label: 'Todos los usuarios' }, ...personas.map(({ id, nombre }) => ({ value: String(id), label: nombre }))]} />
          <div className="fechas">
            <label>Desde <input type="date" value={filtros.desde} max={filtros.hasta || undefined} onChange={(event) => filtrar({ desde: event.target.value })} /></label>
            <label>Hasta <input type="date" value={filtros.hasta} min={filtros.desde || undefined} onChange={(event) => filtrar({ hasta: event.target.value })} /></label>
          </div>
          {conFiltro && <Button text icon="pi pi-filter-slash" label="Limpiar" onClick={() => cambiar(INICIAL)} />}
        </div>
        <div className="pildoras" role="group" aria-label="Tipo de evento">
          {GRUPOS.map(([id, texto]) => <button key={id} type="button" className="pildora" aria-pressed={filtros.grupo === id} onClick={() => filtrar({ grupo: id })}>{texto}</button>)}
        </div>
        {filtros.cliente && <p className="modulo__nota">Solo del cliente {lista.datos?.filas[0]?.cliente ?? filtros.cliente}.</p>}
        {lista.error && !lista.datos && <ErrorCarga texto={lista.error} reintentar={lista.recargar} />}
        {lista.cargando && <Cargando />}
        {lista.datos && (lista.datos.total === 0 ? <Vacio icono="pi-history" titulo="Ningún evento coincide"><p>Cambia las fechas o el tipo de evento.</p></Vacio> : (
          <>
            <TablaActividad filas={lista.datos.filas} alFiltrarCliente={(id) => cambiar({ ...INICIAL, cliente: String(id) })} />
            <p className="modulo__nota">{cuenta(lista.datos.total, 'evento', 'eventos')}{lista.datos.filas[0] && ` · el más reciente, ${fechaHora(lista.datos.filas[0].fecha)}`}</p>
            <Paginas pagina={pagina} porPagina={POR_PAGINA} total={lista.datos.total} alCambiar={(otra) => cambiar({ pagina: otra })} />
          </>
        ))}
      </section>
    </div>
  );
}
