import { Link } from 'react-router-dom';

export interface Dato { texto: string; icono: string; valor: number | undefined; a: string; filtros?: object; tono?: 'listo' | 'error' }

/** Un número grande que abre la lista de donde sale. */
export function Indicador({ texto, icono, valor, a, filtros, tono }: Dato) {
  return (
    <Link to={a} state={filtros && { filtros }} className={`kpi ${tono ? `kpi--${tono}` : ''}`}>
      <span><i className={`pi ${icono} cuadro`} aria-hidden="true" />{texto}</span><strong>{valor === undefined ? '…' : valor.toLocaleString('es-PE')}</strong>
    </Link>
  );
}
