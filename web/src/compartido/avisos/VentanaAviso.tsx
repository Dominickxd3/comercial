import { Button } from 'primereact/button';
import { Dialog } from 'primereact/dialog';

import { DibujoCono, DibujoSesion } from './Dibujos';
import './ventana-aviso.scss';

export interface ContenidoAviso { dibujo: 'cono' | 'sesion'; titulo: string; texto: string; accion: string; /** Segundo botón; sin él solo se puede aceptar. */ cancelar?: string }

/** Aviso centrado con dibujo: hay que leerlo antes de seguir. En el celular sube desde abajo o, el de la sesión, ocupa toda la pantalla. */
export function VentanaAviso({ aviso, visible, alResponder }: { aviso: ContenidoAviso; visible: boolean; alResponder: (acepta: boolean) => void }) {
  const { dibujo, titulo, texto, accion, cancelar } = aviso;
  return (
    <Dialog visible={visible} onHide={() => { if (visible) alResponder(false); }} showHeader={false} className="ventana-aviso" maskClassName={`ventana-aviso__fondo ventana-aviso__fondo--${dibujo}`}
      pt={{ root: { role: cancelar ? 'dialog' : 'alertdialog', 'aria-labelledby': 'ventana-aviso-titulo', 'aria-describedby': 'ventana-aviso-texto' } }} draggable={false} resizable={false} blockScroll
      baseZIndex={2000}>
      {dibujo === 'cono' ? <DibujoCono /> : <DibujoSesion />}
      <h2 id="ventana-aviso-titulo">{titulo}</h2>
      <p id="ventana-aviso-texto">{texto}</p>
      <div className="ventana-aviso__botones">
        <Button type="button" className="ventana-aviso__aceptar" label={accion} autoFocus onClick={() => alResponder(true)} />
        {cancelar && <Button type="button" text label={cancelar} onClick={() => alResponder(false)} />}
      </div>
    </Dialog>
  );
}
