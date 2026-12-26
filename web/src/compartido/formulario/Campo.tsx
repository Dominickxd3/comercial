import type { ReactNode } from 'react';

/** Etiqueta, control y, si falta el dato, el aviso en rojo que dice qué hacer. */
export function Campo({ id, nombre, falta, children }: { id: string; nombre: ReactNode; falta?: string; children: ReactNode }) {
  return (
    <div className={`campo ${falta ? 'campo--falta' : ''}`}>
      <label htmlFor={id}>{nombre}</label>
      {children}
      {falta && <small className="campo__falta" id={`${id}-falta`} role="alert"><i className="pi pi-exclamation-circle" aria-hidden="true" /> {falta}</small>}
    </div>
  );
}
