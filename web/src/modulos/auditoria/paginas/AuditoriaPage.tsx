import { Button } from 'primereact/button';

import { nombreEntre } from '../../../compartido/formato/nombre';
import { useDatos } from '../../../compartido/api/useDatos';
import { cuenta, fechaHora } from '../../../compartido/formato/fechas';
import { consulta, useFiltros } from '../../../compartido/navegacion/useFiltros';
import { BotonExcel } from '../../../compartido/plantilla/BotonExcel';
import { Buscar } from '../../../compartido/plantilla/Buscar';
import { Elegir } from '../../../compartido/plantilla/Elegir';
import { Cargando, ErrorCarga, Vacio } from '../../../compartido/plantilla/Estados';
import { Paginas } from '../../../compartido/plantilla/Paginas';
import { TarjetasFiltro } from '../../../compartido/plantilla/TarjetasFiltro';
import { Sesiones, Suspendidos } from '../../administracion/componentes/Accesos';
import { useAccesos } from '../../administracion/hooks/useAccesos';
import { TablaActividad } from '../componentes/TablaActividad';
import type { Actividad } from '../utilidades/eventos';

const POR_PAGINA = 25;
const GRUPOS = [
  ['TODOS', 'Todos'], ['INGRESOS', 'Ingresos y salidas'], ['UBICACIONES', 'Ubicaciones'], ['FOTOS', 'Fotografías'], ['CONTACTOS', 'Contactos'],
  ['CLASIFICACION', 'Clasificación'], ['REVISIONES', 'Aprobaciones y observaciones'], ['PERMISOS', 'Permisos'], ['RECHAZOS', 'Ingresos fallidos'],
] as const;
/** Con `ver` se muestran las sesiones o los suspendidos en lugar del historial. */
const INICIAL = { ver: '', grupo: 'TODOS', buscar: '', desde: '', hasta: '', usuario: '', cliente: '', pagina: 1 };
const DIAS = 7;
// El día en Lima, que es el que entiende la API
const haceDias = (): string => new Date(Date.now() - 5 * 3_600_000 - DIAS * 86_400_000).toISOString().slice(0, 10);

/** Seguridad y auditoría en una pantalla: las tarjetas eligen qué se ve debajo. */
export function AuditoriaPage() {
  const [{ ver, ...filtros }, cambiar] = useFiltros(INICIAL);
  const filtrar = (cambio: Partial<typeof INICIAL>) => cambiar({ pagina: 1, ...cambio });
  const semana = haceDias();
  const eventos = useDatos<{ eventos: number }>('/administracion/actividad/resumen').datos?.eventos;
  const fallidos = useDatos<{ total: number }>(`/administracion/actividad?${consulta({ grupo: 'RECHAZOS', desde: semana })}`).datos?.total;
  const permisos = useDatos<{ total: number }>(`/administracion/actividad?${consulta({ grupo: 'PERMISOS', desde: semana })}`).datos?.total;
  const { pagina, ...sinPagina } = filtros;
  const lista = useDatos<{ total: number; filas: Actividad[] }>(ver ? null : `/administracion/actividad?${consulta(filtros)}`);
  const accesos = useAccesos();
  const personas = accesos.personas ?? [];
  const activas = personas.filter(({ sesion }) => sesion === 'ACTIVA');
  const cortadas = personas.filter(({ estado }) => estado !== 'HABILITADO');
  const conFiltro = Object.entries(sinPagina).some(([clave, valor]) => valor !== INICIAL[clave as keyof typeof INICIAL]);
  const deLaSemana = filtros.desde === semana && (filtros.grupo === 'RECHAZOS' || filtros.grupo === 'PERMISOS');
  const elegida = ver || (deLaSemana ? filtros.grupo : 'TODOS');
  const elegir = (valor: string) => cambiar({ ...INICIAL, ...(valor === 'SESIONES' || valor === 'SUSPENDIDOS' ? { ver: valor } : valor === 'TODOS' ? {} : { grupo: valor, desde: semana }) });

  return (
    <div className="modulo">
      <header className="modulo__titulo">
        <div><h1>Seguridad y auditoría</h1><p>Quién hizo qué, cuándo y desde dónde. Los ingresos fallidos y los permisos cuentan los últimos {DIAS} días.</p></div>
        {!ver && <BotonExcel ruta={`/administracion/actividad/excel?${consulta(sinPagina)}`} nombre="auditoria.xlsx" />}
      </header>
      <TarjetasFiltro nombre="Qué revisar" valor={elegida} alElegir={elegir} opciones={[
        { valor: 'TODOS', texto: 'Toda la actividad', icono: 'pi-history', total: eventos },
        { valor: 'RECHAZOS', texto: 'Ingresos fallidos', icono: 'pi-exclamation-triangle', total: fallidos },
        { valor: 'PERMISOS', texto: 'Cambios de permisos', icono: 'pi-key', total: permisos },
        { valor: 'SESIONES', texto: 'Sesiones activas', icono: 'pi-desktop', total: accesos.personas ? activas.length : undefined },
        { valor: 'SUSPENDIDOS', texto: 'Accesos suspendidos', icono: 'pi-ban', total: accesos.personas ? cortadas.length : undefined },
      ]} />
      {ver && !accesos.personas && (accesos.error ? <ErrorCarga texto={accesos.error} reintentar={accesos.recargar} /> : <Cargando />)}
      {ver === 'SESIONES' && accesos.personas && <Sesiones personas={activas} alCerrar={(persona) => void accesos.cerrarSesion(persona)} />}
      {ver === 'SUSPENDIDOS' && accesos.personas && <Suspendidos personas={cortadas} alHabilitar={(persona) => void accesos.habilitar(persona)} />}
      {accesos.ventanas}
      {!ver && <section className="seccion">
        <h2>Historial de actividad</h2>
        <div className="modulo__barra">
          <Buscar valor={filtros.buscar} acepta="ip" texto="Buscar usuario, cliente, IP o evento" alBuscar={(buscar) => filtrar({ buscar })} />
          <Elegir value={filtros.usuario} nombre="Usuario" onChange={(value) => filtrar({ usuario: value })}
            options={[{ value: '', label: 'Todos los usuarios' }, ...personas.map(({ id, nombre }) => ({ value: String(id), label: nombreEntre(nombre, personas) }))]} />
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
      </section>}
    </div>
  );
}
