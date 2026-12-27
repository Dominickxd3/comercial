import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ConfirmDialog, confirmDialog } from 'primereact/confirmdialog';

import { ErrorApi, mensajeDe } from '../api/api';
import { recortar } from './recortar';
import { prepararSonido, sonar } from './sonido';
import { type Aviso, type AvisoVisible, TarjetaAvisos } from './TarjetaAvisos';
import { type ContenidoAviso, VentanaAviso } from './VentanaAviso';

interface Pregunta { titulo: string; texto: string; accion: string; peligro?: boolean }
interface Avisos { exito: (texto: string) => void;
  /** Ventana con el cono: hay que cerrarla para seguir. */
  error: (error: unknown) => void;
  /** Pregunta con dibujo, para lo que merece toda la atención. */
  avisar: (aviso: ContenidoAviso) => Promise<boolean>;
  /** Lo que hizo otra persona, o el saludo al entrar. */
  novedad: (...avisos: Aviso[]) => void; preguntar: (pregunta: Pregunta) => Promise<boolean> }
const Contexto = createContext<Avisos | null>(null);

const MAX_VISIBLES = 4;
let siguiente = 1;

/** Avisos en la esquina. Con más de cuatro a la vez salen los más antiguos; una respuesta repetida no se acumula. */
export function AvisosProvider({ children }: { children: ReactNode }) {
  const [visibles, setVisibles] = useState<AvisoVisible[]>([]);
  const [ventana, setVentana] = useState<{ aviso: ContenidoAviso; visible: boolean } | null>(null);
  const responder = useRef<(acepta: boolean) => void>(() => undefined);
  useEffect(prepararSonido, []);
  const avisos = useMemo<Avisos>(() => {
    const avisar = (aviso: ContenidoAviso) => new Promise<boolean>((resolve) => {
      // Solo una a la vez: la anterior queda como cancelada
      responder.current(false);
      responder.current = resolve;
      sonar(true);
      setVentana({ aviso, visible: true });
    });
    // Todo aviso suena, salvo que la persona lo haya apagado en la campana
    const mostrar = (...nuevos: Aviso[]) => { if (nuevos.length === 0) return; sonar(nuevos.some(({ nivel }) => nivel === 'warn' || nivel === 'error')); setVisibles((antes) => recortar([
      ...antes.filter(({ titulo, texto }) => !nuevos.some((nuevo) => nuevo.titulo === titulo && nuevo.texto === texto)),
      ...nuevos.map((nuevo) => ({ ...nuevo, id: siguiente++ })),
    ], MAX_VISIBLES)); };
    return {
      exito: (texto) => mostrar({ nivel: 'success', titulo: texto }),
      error: (error) => {
        // Sesión vencida: ya se está mostrando el ingreso con ese mismo aviso
        if (error instanceof ErrorApi && error.estado === 401) return;
        void avisar({ dibujo: 'cono', titulo: 'Lo sentimos', texto: mensajeDe(error), accion: 'Entendido' });
      },
      avisar,
      novedad: mostrar,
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
      <TarjetaAvisos avisos={visibles} quitar={(id) => setVisibles((antes) => antes.filter((aviso) => aviso.id !== id))} quitarTodos={() => setVisibles([])} />
      <ConfirmDialog />
      {ventana && <VentanaAviso {...ventana} alResponder={(acepta) => { responder.current(acepta); responder.current = () => undefined; setVentana((antes) => antes && { ...antes, visible: false }); }} />}
      {children}
    </Contexto.Provider>
  );
}

export function useAvisos(): Avisos {
  const avisos = useContext(Contexto);
  if (!avisos) throw new Error('Falta AvisosProvider.');
  return avisos;
}
