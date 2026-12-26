import type { ReactNode } from 'react';
import { Button } from 'primereact/button';
import { ProgressSpinner } from 'primereact/progressspinner';

import { DibujoCono } from '../avisos/Dibujos';
import '../avisos/ventana-aviso.scss';

export function Cargando({ texto = 'Cargando…' }: { texto?: string }) {
  return (
    <div className="estado" role="status">
      <ProgressSpinner strokeWidth="4" aria-hidden="true" /> <p>{texto}</p>
    </div>
  );
}

export function ErrorCarga({ texto, reintentar }: { texto: string; reintentar: () => void }) {
  return (
    <div className="estado" role="alert">
      <DibujoCono /> <strong className="estado__titulo">Lo sentimos</strong> <p>{texto}</p>
      <Button className="ventana-aviso__aceptar" label="Reintentar" onClick={reintentar} />
    </div>
  );
}

export function Vacio({ icono, titulo, children }: { icono: string; titulo: string; children?: ReactNode }) {
  return (
    <div className="estado">
      <i className={`pi ${icono}`} aria-hidden="true" /> <strong>{titulo}</strong>
      {children}
    </div>
  );
}
