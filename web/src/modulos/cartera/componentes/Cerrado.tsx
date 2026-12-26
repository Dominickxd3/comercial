import type { ReactNode } from 'react';

import { Button } from 'primereact/button';

/** Lo guardado que el vendedor ya no puede cambiar. */
export function Cerrado({ children }: { children: ReactNode }) {
  return <p className="cerrado" role="note"><i className="pi pi-lock" aria-hidden="true" /> <span>{children}</span></p>;
}

/** Los contactos se guardan después de la foto. */
export function FaltaFoto({ que, alIr }: { que: string; alIr: () => void }) {
  return (
    <div className="revision__vacio">
      <i className="pi pi-camera" aria-hidden="true" />
      <span>Primero agrega la foto del cliente. Sin ella no se {que}.</span>
      <Button size="small" label="Agregar la foto" onClick={alIr} />
    </div>
  );
}
