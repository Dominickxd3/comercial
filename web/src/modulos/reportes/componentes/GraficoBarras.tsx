import { cuenta } from '../../../compartido/formato/fechas';
import { escala } from '../utilidades/escala';

export interface Columna { clave: string; titulo: string; fecha: string; clientes: number; aprobados: number }
const SERIES = [['clientes', 'Clientes trabajados'], ['aprobados', 'Aprobados']] as const;
/** El mes corto cabe siempre; con más fechas que estas, se escriben menos. */
const MUCHAS = 12;

/** Dos barras por fecha, con su número encima y el eje a la izquierda. Tocar una fecha abre su detalle. */
export function GraficoBarras({ columnas, alTocar }: { columnas: Columna[]; alTocar: (clave: string) => void }) {
  const eje = escala(Math.max(...columnas.flatMap(({ clientes, aprobados }) => [clientes, aprobados])));
  const tope = eje.at(-1)!;
  return (
    <div className={`grafico ${columnas.length > MUCHAS ? 'grafico--muchas' : ''}`}>
      <ul className="grafico__leyenda">{SERIES.map(([id, texto]) => <li key={id}><i className={`grafico__${id}`} />{texto}</li>)}</ul>
      <div className="grafico__eje" aria-hidden="true">{eje.map((valor) => <span key={valor} style={{ bottom: `${(valor / tope) * 100}%` }}>{valor.toLocaleString('es-PE')}</span>)}</div>
      <div className="grafico__columnas"><div className="grafico__guias" aria-hidden="true">{eje.map((valor) => <i key={valor} style={{ bottom: `${(valor / tope) * 100}%` }} />)}</div>{columnas.map((columna) => {
        const { clave, titulo, fecha, clientes, aprobados } = columna;
        return (
          <button key={clave} type="button" className="grafico__columna" disabled={clientes + aprobados === 0} onClick={() => alTocar(clave)}
            aria-label={`${titulo} ${fecha}: ${cuenta(clientes, 'cliente trabajado', 'clientes trabajados')}, ${cuenta(aprobados, 'aprobado', 'aprobados')}`}>
            <span className="grafico__zona">{SERIES.map(([id]) => <span key={id} className={`grafico__barra grafico__${id}`} style={{ height: `${(columna[id] / tope) * 100}%` }}>{columna[id] > 0 && <b>{columna[id].toLocaleString('es-PE')}</b>}</span>)}</span>
            <span className="grafico__fecha"><strong>{fecha ? <>{titulo.slice(0, 3)}<span>{titulo.slice(3)}</span></> : titulo}</strong>{fecha && <small>{fecha}</small>}</span>
          </button>
        );
      })}</div>
    </div>
  );
}
