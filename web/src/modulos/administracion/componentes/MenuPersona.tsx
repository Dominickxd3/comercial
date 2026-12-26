import { useRef } from 'react';
import { Menu } from 'primereact/menu';
import type { MenuItem } from 'primereact/menuitem';

export function MenuPersona({ nombre, opciones }: { nombre: string; opciones: MenuItem[] }) {
  const menu = useRef<Menu>(null);
  return (
    <>
      <button type="button" className="boton-mas" aria-haspopup="menu" aria-label={`Opciones de ${nombre}`} onClick={(event) => { event.stopPropagation(); menu.current?.toggle(event); }}><i className="pi pi-ellipsis-v" aria-hidden="true" /></button>
      <Menu ref={menu} popup popupAlignment="right" model={opciones} className="menu-persona" />
    </>
  );
}
