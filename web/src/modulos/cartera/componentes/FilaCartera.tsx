import { Link } from 'react-router-dom';

import { cuenta } from '../../../compartido/formato/fechas';
import type { Cartera } from '../tipos/cliente';

/** Una cartera y cuánto lleva registrado. Abre sus clientes. */
export function FilaCartera({ cartera: { codigo, nombre, clientes, nuevos, completos } }: { cartera: Cartera }) {
  const faltan = clientes - completos;
  return (
    <li>
      <Link to="/clientes" state={{ filtros: { cartera: codigo } }} className="cartera">
        <span className="cartera__nombre">
          <span><strong title={nombre ?? undefined}>{nombre ?? 'Sin cartera'}</strong><small>{nombre ? `Cartera ${codigo}` : 'Sin vendedor asignado'}</small></span>
          {nuevos > 0 && <span className="marca marca--nuevo">{cuenta(nuevos, 'nuevo', 'nuevos')}</span>}
          <i className="pi pi-chevron-right" aria-hidden="true" />
        </span>
        <span className="cartera__avance"><strong>{clientes ? Math.floor((completos / clientes) * 100) : 0} %</strong><small>{completos.toLocaleString('es-PE')} de {cuenta(clientes, 'cliente completo', 'clientes completos')}</small></span>
        <progress max={Math.max(1, clientes)} value={completos} aria-label={`Avance de ${nombre ?? 'los clientes sin cartera'}`} />
        <small>{clientes > 0 && faltan === 0 ? 'Todo registrado' : `${faltan === 1 ? 'Falta' : 'Faltan'} ${cuenta(faltan, 'cliente', 'clientes')} por completar`}</small>
      </Link>
    </li>
  );
}
