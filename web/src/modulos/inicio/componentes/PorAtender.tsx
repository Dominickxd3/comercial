import { Link } from 'react-router-dom';

export interface Pendiente { texto: string; hacer: string; icono: string; valor: number | undefined; a: string; filtros: object }

/** Lo que espera a alguien y cuántos son. Lo que está en cero no aparece. */
export function PorAtender({ filas }: { filas: Pendiente[] }) {
  const visibles = filas.filter(({ valor }) => valor);
  return (
    <section className="panel-inicio" aria-labelledby="inicio-atender">
      <h2 id="inicio-atender">Por atender</h2>
      {visibles.length === 0 ? <p className="modulo__nota">Todo está al día.</p> : (
        <ul className="breve">
          {visibles.map(({ texto, hacer, icono, valor, a, filtros }) => (
            <li key={texto}><Link to={a} state={{ filtros }} title={hacer}><i className={`pi ${icono}`} aria-hidden="true" /><span>{texto}</span><b>{valor!.toLocaleString('es-PE')}</b></Link></li>
          ))}
        </ul>
      )}
    </section>
  );
}
