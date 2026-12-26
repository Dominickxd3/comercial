import { createContext, useContext, useMemo, useRef, type ReactNode } from 'react';
import { ConfirmDialog, confirmDialog } from 'primereact/confirmdialog';
import { Toast } from 'primereact/toast';

import { mensajeDe } from '../api/api';

interface Pregunta { titulo: string; texto: string; accion: string; peligro?: boolean }
interface Avisos { exito: (texto: string) => void; error: (error: unknown) => void; preguntar: (pregunta: Pregunta) => Promise<boolean> }
const Contexto = createContext<Avisos | null>(null);

export function AvisosProvider({ children }: { children: ReactNode }) {
  const toast = useRef<Toast>(null);
  const avisos = useMemo<Avisos>(() => ({
    exito: (texto) => toast.current?.show({ severity: 'success', summary: texto, life: 3_500 }),
    error: (error) => toast.current?.show({ severity: 'error', summary: mensajeDe(error), life: 8_000 }),
    preguntar: ({ titulo, texto, accion, peligro }) => new Promise((resolve) => {
      confirmDialog({
        header: titulo, message: texto, acceptLabel: accion, rejectLabel: 'Cancelar', defaultFocus: 'reject', draggable: false,
        acceptClassName: peligro ? 'p-button-danger' : undefined, rejectClassName: 'p-button-secondary',
        accept: () => resolve(true), reject: () => resolve(false), onHide: () => resolve(false),
      });
    }),
  }), []);
  return (
    <Contexto.Provider value={avisos}>
      <Toast ref={toast} position="top-center" />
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
