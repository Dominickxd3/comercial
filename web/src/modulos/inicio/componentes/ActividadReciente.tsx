import { Link } from 'react-router-dom';

import { useDatos } from '../../../compartido/api/useDatos';
import { fechaHora } from '../../../compartido/formato/fechas';
import { nombreCorto } from '../../../compartido/formato/nombre';
import { iniciales } from '../../../compartido/plantilla/menu';
import { type Movimiento, visitasDe } from '../utilidades/actividad';

const FILAS = 6;

/** Lo último que hizo el equipo: una fila por cliente trabajado, que abre su ficha. `historial` es la pantalla con el detalle, si su rol la tiene. */
export function ActividadReciente({ historial }: { historial?: { a: string; texto: string } }) {
  const { datos, error } = useDatos<{ movimientos: Movimiento[] }>('/reportes/reciente');
  const visitas = visitasDe(datos?.movimientos ?? [], FILAS);
  return (
    <section className="panel-inicio" aria-labelledby="inicio-reciente">
      <div className="inicio__titulo"><div><h2 id="inicio-reciente">Actividad reciente</h2><p>Últimos clientes trabajados por el equipo</p></div>
        {historial && <Link to={historial.a}>{historial.texto}</Link>}</div>
      {!datos ? <p className="modulo__nota">{error ?? 'Cargando…'}</p> : visitas.length === 0 ? <p className="modulo__nota">Todavía nadie registró datos.</p> : (
        <ul className="reciente">
          {visitas.map(({ id, fecha, persona, clienteId, cliente, hechos, casillas }) => (
            <li key={id}>
              <Link to={`/clientes/${clienteId}`} title={hechos.map(({ texto }) => texto).join(' · ')}>
                <span className="reciente__siglas" aria-hidden="true">{iniciales(persona)}</span>
                <span className="reciente__quien"><strong>{cliente}</strong><small title={persona}>{nombreCorto(persona)}</small></span>
                {casillas.map((casilla, i) => (casilla
                  ? <span key={i} className={`reciente__casilla ${casilla.tono ? `reciente--${casilla.tono}` : ''}`}><i className={`pi ${casilla.icono}`} aria-hidden="true" />{casilla.texto}</span>
                  : <span key={i} className="reciente__casilla reciente__casilla--nada" aria-hidden="true" />))}
                <time dateTime={fecha}>{fechaHora(fecha)}</time>
                <i className="pi pi-chevron-right" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
