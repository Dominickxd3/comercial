import { Link } from 'react-router-dom';

import { useDatos } from '../../../compartido/api/useDatos';
import { fechaHora } from '../../../compartido/formato/fechas';
import { type Movimiento, visitasDe } from '../utilidades/actividad';

const FILAS = 3;

/** Los últimos clientes que trabajó la persona, para volver a ellos. Lo que hizo en cada uno está en su ficha. */
export function MiActividad() {
  const { datos, error } = useDatos<{ movimientos: Movimiento[] }>('/reportes/reciente');
  const visitas = visitasDe(datos?.movimientos ?? [], FILAS);
  return (
    <section className="panel-inicio" aria-labelledby="inicio-reciente">
      <h2 id="inicio-reciente">Mis últimos clientes</h2>
      {!datos ? <p className="modulo__nota">{error ?? 'Cargando…'}</p> : visitas.length === 0 ? <p className="modulo__nota">Los clientes que registres aparecerán aquí.</p> : (
        <ul className="breve">
          {visitas.map(({ id, fecha, clienteId, cliente, hechos }) => (
            <li key={id}><Link to={`/clientes/${clienteId}`} title={hechos.map(({ texto }) => texto).join(', ')}><span>{cliente}</span><time dateTime={fecha}>{fechaHora(fecha)}</time></Link></li>
          ))}
        </ul>
      )}
    </section>
  );
}
