import { useDatos } from '../../../compartido/api/useDatos';
import { cuenta } from '../../../compartido/formato/fechas';
import type { ServicioMapa } from '../../../compartido/mapas/consumo';
import { Cargando, ErrorCarga, Vacio } from '../../../compartido/plantilla/Estados';
import { ClaveMapa } from '../componentes/ClaveMapa';

interface Fila { servicio: ServicioMapa; hoy: number; rechazadas: number; mes: number; gratisMes: number }
interface Dia { dia: string; consultas: number; rechazadas: number; servicios: Partial<Record<ServicioMapa, number>> }
type Consumo = { listo: false } | { listo: true; renueva: string; limiteDiario: number; servicios: Fila[]; dias: Dia[] };

const SERVICIO: Record<ServicioMapa, [string, string]> = {
  MAPA: ['Mapas', 'Ya no gastan: se ven gratis'], SUGERENCIAS: ['Buscar dirección', 'Lista de direcciones'], DETALLE: ['Elegir dirección', 'Coordenadas de la elegida'],
  TEXTO: ['Búsqueda ampliada', 'Cuando la lista sale vacía'], CERCANAS: ['Mover el marcador', 'Dirección del nuevo lugar'],
};
const ORDEN = Object.keys(SERVICIO) as ServicioMapa[];
/** Desde aquí conviene cuidar lo que queda. */
const POCO = 0.8;
const CUOTAS = 'https://console.cloud.google.com/google/maps-apis/quotas';
const HORA = new Intl.DateTimeFormat('es-PE', { hour: 'numeric', minute: '2-digit' });
const DIA = new Intl.DateTimeFormat('es-PE', { weekday: 'short', day: '2-digit', month: 'short', timeZone: 'UTC' });
const n = (valor: number): string => valor.toLocaleString('es-PE');

function Uso({ usado, tope }: { usado: number; tope: number }) {
  const nivel = usado >= tope ? 'error' : usado >= tope * POCO ? 'pendiente' : 'listo';
  return <span className={`uso uso--${nivel}`}><span><b>{n(usado)}</b> de {n(tope)}</span><progress max={tope} value={Math.min(usado, tope)} aria-hidden="true" /></span>;
}

export function ConsumoMapasPage() {
  const { datos, error, recargar } = useDatos<Consumo>('/administracion/consumo-mapas');
  if (!datos) return error ? <ErrorCarga texto={error} reintentar={recargar} /> : <Cargando />;
  if (!datos.listo) return <div className="modulo"><Vacio icono="pi-gauge" titulo="Falta activar el consumo de mapas"><p>Ejecuta en la base el script 014_consumo_google.sql y recarga esta página.</p><ClaveMapa /></Vacio></div>;
  const { servicios, dias, limiteDiario, renueva } = datos;
  const agotado = servicios.some(({ hoy, rechazadas }) => hoy >= limiteDiario || rechazadas > 0);
  const poco = servicios.some(({ hoy }) => hoy >= limiteDiario * POCO);
  const [tono, icono, texto] = agotado ? ['error', 'pi-exclamation-circle', 'Cuota agotada hoy'] : poco ? ['pendiente', 'pi-clock', 'Queda poca cuota'] : ['listo', 'pi-check-circle', 'Con cuota disponible'];

  return (
    <div className="modulo">
      <header className="modulo__titulo">
        <div><h1>Consumo de mapas</h1><p>La cuota diaria se renueva a las {HORA.format(new Date(renueva))}</p></div>
        <div className="consumo__estado"><span className={`marca marca--${tono}`} role="status"><i className={`pi ${icono}`} aria-hidden="true" /> {texto}</span><ClaveMapa /></div>
      </header>
      <section className="seccion">
        <h2>Consultas a Google</h2>
        <table className="rejilla consumo">
          <thead><tr><th>Servicio</th><th>Hoy</th><th>Este mes</th><th className="rejilla__numero">Rechazadas hoy</th></tr></thead>
          <tbody>{servicios.map(({ servicio, hoy, mes, gratisMes, rechazadas }) => (
            <tr key={servicio}>
              <td className="rejilla__principal"><span className="rejilla__dos"><strong>{SERVICIO[servicio][0]}</strong><small>{SERVICIO[servicio][1]}</small></span></td>
              <td data-titulo="Hoy"><Uso usado={hoy} tope={limiteDiario} /></td><td data-titulo="Este mes"><Uso usado={mes} tope={gratisMes} /></td>
              <td data-titulo="Rechazadas hoy" className="rejilla__numero">{n(rechazadas)}</td>
            </tr>
          ))}</tbody>
        </table>
        <p className="modulo__nota">Cuenta lo consultado desde este portal. Si otro sistema usa la misma clave, el total está en <a href={CUOTAS} target="_blank" rel="noreferrer">Google Cloud</a>.</p>
      </section>
      <section className="seccion">
        <h2>Últimos 31 días</h2>
        {dias.length === 0 ? <p className="modulo__nota">Todavía no hay consultas registradas.</p> : (
          <table className="rejilla">
            <thead><tr><th>Día</th>{ORDEN.map((uno) => <th key={uno} className="rejilla__numero">{SERVICIO[uno][0]}</th>)}<th className="rejilla__numero">Total</th></tr></thead>
            <tbody>{dias.map(({ dia, consultas, rechazadas, servicios: suyos }) => (
              <tr key={dia}>
                <td className="rejilla__principal"><span className="rejilla__dos"><strong>{DIA.format(new Date(dia))}</strong>{rechazadas > 0 && <small>{cuenta(rechazadas, 'rechazada', 'rechazadas')}</small>}</span></td>
                {ORDEN.map((uno) => <td key={uno} data-titulo={SERVICIO[uno][0]} className="rejilla__numero">{n(suyos[uno] ?? 0)}</td>)}
                <td data-titulo="Total" className="rejilla__numero"><strong>{n(consultas)}</strong></td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </section>
    </div>
  );
}
