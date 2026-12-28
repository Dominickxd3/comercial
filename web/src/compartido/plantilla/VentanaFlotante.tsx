import type { ReactNode } from 'react';
import { Dialog } from 'primereact/dialog';

/** Ventana al centro, sin salir de la lista. Se cierra solo con la X o con Esc: tocar fuera no la cierra. */
export function VentanaFlotante({ titulo, ancho = 'normal', alCerrar, children }: { titulo: ReactNode; ancho?: 'normal' | 'grande'; alCerrar: () => void; children: ReactNode }) {
  return (
    <Dialog visible onHide={alCerrar} header={<div className="flotante__titulo">{titulo}</div>} className={`flotante flotante--${ancho}`} draggable={false} resizable={false} blockScroll>
      {children}
    </Dialog>
  );
}
