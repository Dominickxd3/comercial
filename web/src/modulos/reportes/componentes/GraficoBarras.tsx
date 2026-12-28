import { useState } from 'react';

import { cuenta } from '../../../compartido/formato/fechas';
import { escala } from '../utilidades/escala';

export interface Columna { clave: string; titulo: string; fecha: string; clientes: number; aprobados: number }
const SERIES = [['clientes', 'Clientes trabajados'], ['aprobados', 'Aprobados']] as const;
/** El mes corto cabe siempre; con más fechas que estas, se escriben menos. */
const MUCHAS = 12;

/** Dos barras por fecha, con su número encima. Tocar una fecha abre su detalle; tocar un nombre de arriba quita o devuelve esas barras. */
export function GraficoBarras({ columnas, alTocar }: { columnas: Columna[]; alTocar: (clave: string) => void }) {
  const [oculta, setOculta] = useState<string | null>(null);
  const series = SERIES.filter(([id]) => id !== oculta);
  const eje = escala(Math.max(...columnas.flatMap((columna) => series.map(([id]) => columna[id]))));
  const tope = eje.at(-1)!;
  return (
    <div className={`grafico ${columnas.length > MUCHAS ? 'grafico--muchas' : ''}`}>
      <ul className="grafico__leyenda">{SERIES.map(([id, texto]) => <li key={id}><button type="button" aria-pressed={id !== oculta} title={id === oculta ? `Mostrar ${texto.toLowerCase()}` : `Quitar ${texto.toLowerCase()}`} onClick={() => setOculta(id === oculta ? null : id)}><i className={`grafico__${id}`} />{texto}</button></li>)}</ul>
      <div className="grafico__eje" aria-hidden="true">{eje.map((valor) => <span key={valor} style={{ bottom: `${(valor / tope) * 100}%` }}>{valor.toLocaleString('es-PE')}</span>)}</div>
      <div className="grafico__columnas"><div className="grafico__guias" aria-hidden="true">{eje.map((valor) => <i key={valor} style={{ bottom: `${(valor / tope) * 100}%` }} />)}</div>{columnas.map((columna) => {
        const { clave, titulo, fecha, clientes, aprobados } = columna;
        return (
          <button key={clave} type="button" className="grafico__columna" disabled={clientes + aprobados === 0} onClick={() => alTocar(clave)}
            aria-label={`${titulo} ${fecha}: ${cuenta(clientes, 'cliente trabajado', 'clientes trabajados')}, ${cuenta(aprobados, 'aprobado', 'aprobados')}`}>
            <span className="grafico__zona">{series.map(([id]) => <span key={id} className={`grafico__barra grafico__${id}`} style={{ height: `${(columna[id] / tope) * 100}%` }}>{columna[id] > 0 && <b>{columna[id].toLocaleString('es-PE')}</b>}</span>)}</span>
            {clientes + aprobados > 0 && <span className="globo" aria-hidden="true"><strong>{[titulo, fecha].filter(Boolean).join(', ')}</strong>{SERIES.map(([id, texto]) => <span key={id}><i className={`grafico__${id}`} />{texto}<b>{columna[id].toLocaleString('es-PE')}</b></span>)}<small>Toca para ver el detalle</small></span>}
            <span className="grafico__fecha"><strong>{fecha ? <>{titulo.slice(0, 3)}<span>{titulo.slice(3)}</span></> : titulo}</strong>{fecha && <small>{fecha}</small>}</span>
          </button>
        );
      })}</div>
    </div>
  );
}
