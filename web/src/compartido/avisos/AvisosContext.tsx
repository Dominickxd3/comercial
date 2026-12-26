import { createContext, useContext, useMemo, useRef, type ReactNode } from 'react';
import { ConfirmDialog, confirmDialog } from 'primereact/confirmdialog';
import { Toast } from 'primereact/toast';

import { mensajeDe } from '../api/api';

interface Pregunta { titulo: string; texto: string; accion: string; peligro?: boolean }
interface Novedad { nivel: 'info' | 'success' | 'warn' | 'error'; titulo: string; detalle: ReactNode }
interface Avisos { exito: (texto: string) => void; error: (error: unknown) => void;
  /** Lo que hizo otra persona. Si hay una respuesta propia en pantalla no la tapa: queda en la campana. */
  novedad: (novedad: Novedad) => void; quitar: () => void; preguntar: (pregunta: Pregunta) => Promise<boolean> }
const Contexto = createContext<Avisos | null>(null);

/** Un solo aviso a la vez, en la esquina: el nuevo reemplaza al anterior. */
export function AvisosProvider({ children }: { children: ReactNode }) {
  const toast = useRef<Toast>(null);
  const propioHasta = useRef(0);
  const avisos = useMemo<Avisos>(() => {
    const propio = (severity: 'success' | 'error', summary: string, life: number) => { propioHasta.current = Date.now() + life; toast.current?.replace({ severity, summary, life }); };
    return {
      exito: (texto) => propio('success', texto, 3_500),
      error: (error) => propio('error', mensajeDe(error), 8_000),
      novedad: ({ nivel, titulo, detalle }) => {
        if (Date.now() < propioHasta.current) return;
        toast.current?.replace({ severity: nivel, summary: titulo, detail: detalle, life: nivel === 'warn' || nivel === 'error' ? 10_000 : 6_000 });
      },
      quitar: () => toast.current?.clear(),
      preguntar: ({ titulo, texto, accion, peligro }) => new Promise((resolve) => {
        confirmDialog({
          header: titulo, message: texto, acceptLabel: accion, rejectLabel: 'Cancelar', defaultFocus: 'reject', draggable: false,
          acceptClassName: peligro ? 'p-button-danger' : undefined, rejectClassName: 'p-button-secondary',
          accept: () => resolve(true), reject: () => resolve(false), onHide: () => resolve(false),
        });
      }),
    };
  }, []);
  return (
    <Contexto.Provider value={avisos}>
      <Toast ref={toast} position="top-right" onRemove={() => { propioHasta.current = 0; }} />
      <ConfirmDialog />
      {children}
    </Contexto.Provider>
  );
}

export function useAvisos(): Avisos {
  const avisos = useContext(Contexto);
  if (!avisos) throw new Error('Falta AvisosProvider.');
  return avisos;
}
