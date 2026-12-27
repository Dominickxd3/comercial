import { type PointerEvent as Toque, useRef } from 'react';

import type { Lugar } from './google-libre';
import { dibujoCliente } from './marcadores';

export interface MarcaGoogle extends Lugar { id: string; titulo: string; /** Debajo del nombre: de qué es la ubicación. */ detalle?: string; nota?: string; color: string }
interface Props {
  marca: MarcaGoogle; x: number; y: number; abierta: boolean; alTocar: () => void;
  /** Con él, el ícono se arrastra. Recibe cuánto se movió. */
  alSoltar?: (dx: number, dy: number) => void;
}

/** La persona con el color de su tipo. Al tocarla sale la tarjeta con el nombre. */
export function IconoCliente({ marca, x, y, abierta, alTocar, alSoltar }: Props) {
  const caja = useRef<HTMLDivElement>(null);
  const desde = useRef<{ x: number; y: number } | null>(null);
  const arrastrado = useRef(false);
  const poner = (dx: number, dy: number) => { if (caja.current) caja.current.style.transform = `translate(${x + dx}px, ${y + dy}px) scale(var(--inversa, 1))`; };
  const tomar = (event: Toque) => { arrastrado.current = false; if (!alSoltar || event.button !== 0) return; desde.current = { x: event.clientX, y: event.clientY }; event.currentTarget.setPointerCapture(event.pointerId); };
  const mover = (event: Toque) => { if (desde.current) poner(event.clientX - desde.current.x, event.clientY - desde.current.y); };
  const soltar = (event: Toque) => {
    if (!desde.current) return;
    const [dx, dy] = [event.clientX - desde.current.x, event.clientY - desde.current.y];
    desde.current = null;
    if (Math.hypot(dx, dy) <= 3) { poner(0, 0); return; }
    arrastrado.current = true;
    alSoltar?.(dx, dy);
  };
  return (
    <div ref={caja} className={`mapa-cliente ${abierta ? 'mapa-cliente--abierto' : ''}`} style={{ transform: `translate(${x}px, ${y}px) scale(var(--inversa, 1))` }}>
      <button type="button" className={`mapa-cliente__icono ${alSoltar ? 'mapa-cliente__icono--movible' : ''}`} title={alSoltar ? 'Arrástralo al lugar exacto' : marca.titulo} aria-label={`Ver de quién es: ${marca.titulo}`} aria-expanded={abierta}
        onPointerDown={tomar} onPointerMove={mover} onPointerUp={soltar} onPointerCancel={() => { desde.current = null; poner(0, 0); }} onClick={() => { if (arrastrado.current) arrastrado.current = false; else alTocar(); }}>
        <img src={dibujoCliente(marca.color)} width={42} height={52} alt="" draggable={false} /></button>
      {abierta && <div className="mapa-cliente__tarjeta" role="status">
        <div><strong>{marca.titulo}</strong>{marca.detalle && <small>{marca.detalle}</small>}{marca.nota && <small className="mapa-cliente__nota" title={marca.nota}>{marca.nota}</small>}</div>
        <button type="button" aria-label="Cerrar" title="Cerrar" onClick={alTocar}><i className="pi pi-times" aria-hidden="true" /></button></div>}
    </div>
  );
}
