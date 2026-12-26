import { useNavigate } from 'react-router-dom';
import { Button } from 'primereact/button';

import { useDatos } from '../../../compartido/api/useDatos';
import { fechaHora } from '../../../compartido/formato/fechas';
import { consulta } from '../../../compartido/navegacion/useFiltros';
import { Cargando, ErrorCarga } from '../../../compartido/plantilla/Estados';
import { useSesion } from '../../acceso/contexto/SesionContext';
import { TablaActividad } from '../../auditoria/componentes/TablaActividad';
import { type Actividad, dispositivo } from '../../auditoria/utilidades/eventos';
import { useAccesos } from '../hooks/useAccesos';
import { ROL } from '../servicios/tipos';
import './administracion.scss';

const DIAS = 7;
const MUESTRA = 5;
// El día en Lima, que es el que entiende la API
const desde = (): string => new Date(Date.now() - 5 * 3_600_000 - DIAS * 86_400_000).toISOString().slice(0, 10);

export function SeguridadPage() {
  const navegar = useNavigate();
  const { usuario } = useSesion();
  const { personas, error, recargar, ventanas, cerrarSesion, habilitar } = useAccesos();
  const semana = desde();
  const fallidos = useDatos<{ total: number; filas: Actividad[] }>(`/administracion/actividad?${consulta({ grupo: 'RECHAZOS', desde: semana })}`).datos;
  const permisos = useDatos<{ total: number; filas: Actividad[] }>(`/administracion/actividad?${consulta({ grupo: 'PERMISOS', desde: semana })}`).datos;
  if (!personas) return error ? <ErrorCarga texto={error} reintentar={recargar} /> : <Cargando />;
  const activas = personas.filter(({ sesion }) => sesion === 'ACTIVA');
  const cortadas = personas.filter(({ estado }) => estado !== 'HABILITADO');
  const verTodo = (grupo: string) => navegar('/auditoria', { state: { filtros: { grupo, desde: semana } } });
  const verCliente = (id: number) => navegar('/auditoria', { state: { filtros: { cliente: String(id) } } });
  const bloque = (titulo: string, grupo: string, vacio: string, datos: { total: number; filas: Actividad[] } | null) => (
    <section className="seccion">
      <div className="modulo__titulo"><h2>{titulo}</h2>{(datos?.total ?? 0) > MUESTRA && <Button text size="small" label={`Ver ${datos!.total.toLocaleString('es-PE')}`} onClick={() => verTodo(grupo)} />}</div>
      {!datos ? <Cargando /> : datos.total === 0 ? <p className="modulo__nota">{vacio}</p> : <TablaActividad filas={datos.filas.slice(0, MUESTRA)} alFiltrarCliente={verCliente} />}
    </section>
  );

  return (
    <div className="modulo">
      <header className="modulo__titulo"><div><h1>Centro de seguridad</h1><p>Cada persona tiene una sola sesión abierta. Los conteos son de los últimos {DIAS} días.</p></div></header>
      <div className="indicadores">
        <div className="indicador"><span>Sesiones activas</span><strong>{activas.length}</strong></div>
        <div className="indicador"><span>Accesos suspendidos</span><strong>{cortadas.length}</strong></div>
        <div className="indicador"><span>Ingresos fallidos</span><strong>{fallidos?.total ?? '…'}</strong></div>
        <div className="indicador"><span>Cambios de permisos</span><strong>{permisos?.total ?? '…'}</strong></div>
      </div>
      <section className="seccion">
        <h2>Sesiones activas</h2>
        {activas.length === 0 ? <p className="modulo__nota">Nadie tiene la sesión abierta.</p> : (
          <table className="rejilla">
            <thead><tr><th>Persona</th><th>Ingresó</th><th>Última actividad</th><th>Dispositivo</th><th>IP</th><th><span className="sr-only">Cerrar</span></th></tr></thead>
            <tbody>{activas.map((persona) => (
              <tr key={persona.id}>
                <td className="rejilla__principal"><span className="rejilla__dos"><strong>{persona.nombre}</strong><small>{persona.cuenta} · {ROL[persona.rol]}</small></span></td>
                <td data-titulo="Ingresó">{fechaHora(persona.ultimoIngreso)}</td><td data-titulo="Última actividad">{fechaHora(persona.ultimaActividad)}</td>
                <td data-titulo="Dispositivo">{dispositivo(persona.navegador)}</td><td data-titulo="IP">{persona.ip ?? 'Sin dato'}</td>
                <td>{persona.cuenta === usuario?.cuenta ? <span className="marca">Eres tú</span> : <Button size="small" severity="danger" outlined label="Cerrar sesión" onClick={() => void cerrarSesion(persona)} />}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </section>
      {cortadas.length > 0 && (
        <section className="seccion">
          <h2>Accesos suspendidos o desactivados</h2>
          <table className="rejilla">
            <thead><tr><th>Persona</th><th>Estado</th><th>Último ingreso</th><th><span className="sr-only">Habilitar</span></th></tr></thead>
            <tbody>{cortadas.map((persona) => (
              <tr key={persona.id}>
                <td className="rejilla__principal"><span className="rejilla__dos"><strong>{persona.nombre}</strong><small>{persona.cuenta} · {ROL[persona.rol]}</small></span></td>
                <td data-titulo="Estado"><span className={`marca ${persona.estado === 'SUSPENDIDO' ? 'marca--error' : ''}`}>{persona.estado === 'SUSPENDIDO' ? 'Suspendido' : 'Desactivado'}</span></td>
                <td data-titulo="Último ingreso">{fechaHora(persona.ultimoIngreso)}</td>
                <td><Button size="small" severity="secondary" label="Habilitar" onClick={() => void habilitar(persona)} /></td>
              </tr>
            ))}</tbody>
          </table>
        </section>
      )}
      {bloque('Ingresos fallidos', 'RECHAZOS', 'Ninguno en los últimos días.', fallidos)}
      {bloque('Cambios de permisos', 'PERMISOS', 'Ninguno en los últimos días.', permisos)}
      {ventanas}
    </div>
  );
}
