import { useState } from 'react';

import { IconoAviso, type Nivel } from './IconoAviso';
import './avisos.scss';

export interface Aviso {
  nivel: Nivel; titulo: string; texto?: string;
  /** Ícono propio (PrimeIcons) en lugar del que se dibuja solo. */
  icono?: string;
  accion?: { texto: string; alTocar: () => void };
  /** Lo que se puede resolver desde el propio aviso; se queda hasta que se atienda o se cierre. */
  decidir?: { texto: string; alTocar: () => void };
}
export interface AvisoVisible extends Aviso { id: number }

function Fila({ aviso, quitar }: { aviso: AvisoVisible; quitar: (id: number) => void }) {
  const { id, nivel, titulo, texto, icono, accion, decidir } = aviso;
  const [sale, setSale] = useState(false);
  return (
    <div className={`aviso aviso--${nivel} ${sale ? 'aviso--sale' : ''}`} onAnimationEnd={({ animationName }) => {
      // `aviso__tiempo` mide cuánto dura; se detiene con el puntero encima
      if (animationName === 'aviso-tiempo') setSale(true);
      else if (animationName === 'aviso-sale') quitar(id);
    }}>
      {icono ? <span className={`icono-nivel icono-nivel--${nivel}`}><i className={`pi ${icono}`} aria-hidden="true" /></span> : <IconoAviso nivel={nivel} />}
      <div className="aviso__cuerpo">
        <strong>{titulo}</strong>
        {texto && <p>{texto}</p>}
        {decidir && <button type="button" className="aviso__decidir" onClick={() => { decidir.alTocar(); setSale(true); }}><i className="pi pi-check" aria-hidden="true" /> {decidir.texto}</button>}
        {accion && <button type="button" className="aviso__accion" onClick={() => { accion.alTocar(); setSale(true); }}>{accion.texto} <i className="pi pi-arrow-right" aria-hidden="true" /></button>}
      </div>
      {!decidir && <span className="aviso__tiempo" />}
    </div>
  );
}

/** Todos los avisos en una sola tarjeta, separados por una línea. La misma de Distribución de rutas. */
export function TarjetaAvisos({ avisos, quitar, quitarTodos }: { avisos: AvisoVisible[]; quitar: (id: number) => void; quitarTodos: () => void }) {
  return (
    <div className={`avisos ${avisos.length ? 'avisos--visible' : ''}`}>
      <div role="log" aria-live="polite" aria-label="Avisos">{avisos.map((aviso) => <Fila key={aviso.id} aviso={aviso} quitar={quitar} />)}</div>
      {avisos.length > 0 && <button type="button" className="avisos__cerrar" aria-label={avisos.length > 1 ? 'Cerrar avisos' : 'Cerrar aviso'} onClick={quitarTodos}><i className="pi pi-times" aria-hidden="true" /></button>}
    </div>
  );
}
