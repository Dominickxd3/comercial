import { Link } from 'react-router-dom';

import { cuenta } from '../../../compartido/formato/fechas';
import type { Cartera } from '../tipos/cliente';

export function FilaCartera({ cartera: { codigo, nombre, clientes, nuevos, completos } }: { cartera: Cartera }) {
  return (
    <li>
      <Link to="/clientes" state={{ filtros: { cartera: codigo } }} className="cliente cliente--cartera">
        <span className="cliente__datos">
          <strong title={nombre ?? undefined}>{nombre ?? 'Sin cartera'}</strong>
          <small>{nombre ? `Cartera ${codigo}` : 'El ERP no les asignó vendedor'} · {cuenta(clientes, 'cliente', 'clientes')}</small>
        </span>
        <span className="cliente__estado">
          {nuevos > 0 && <span className="marca marca--nuevo">{cuenta(nuevos, 'nuevo', 'nuevos')}</span>}
          {clientes > 0 && completos === clientes
            ? <span className="marca marca--listo"><i className="pi pi-check" aria-hidden="true" /> Completa</span>
            : clientes > 0 && <span className="marca">{completos} de {clientes.toLocaleString('es-PE')} completos</span>}
        </span>
        <i className="pi pi-chevron-right" aria-hidden="true" />
      </Link>
    </li>
  );
}
