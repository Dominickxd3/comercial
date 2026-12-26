import './barras.scss';

const MUCHAS = 12;
export interface Barra { clave: string; valor: number; titulo: string; /** Lo que se lee al pasar por encima. */ detalle: string }

/** Barras verticales de una sola medida. Cada una se puede tocar. */
export function Barras({ barras, alTocar }: { barras: Barra[]; alTocar: (clave: string) => void }) {
  const maximo = Math.max(1, ...barras.map(({ valor }) => valor));
  return (
    <div className={`barras ${barras.length > MUCHAS ? 'barras--muchas' : ''}`}>
      {barras.map(({ clave, valor, titulo, detalle }) => (
        <button key={clave} type="button" className="barras__una" aria-label={detalle} data-detalle={detalle} onClick={() => alTocar(clave)}>
          <b>{valor > 0 ? valor.toLocaleString('es-PE') : ''}</b><span style={{ height: `${(valor / maximo) * 100}%` }} /><small>{titulo}</small>
        </button>
      ))}
    </div>
  );
}
