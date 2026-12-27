import { useState } from 'react';
import { Button } from 'primereact/button';

import { api } from '../../../compartido/api/api';
import { equipoActual } from '../../../compartido/mapas/ubicacion';
import { useAvisos } from '../../../compartido/avisos/AvisosContext';
import type { Cliente, Contacto, Punto } from '../../cartera/tipos/cliente';
import { Cerrado } from '../../cartera/componentes/Cerrado';
import { descartar } from '../../sinConexion/servicios/cola';
import { ContactoForm } from './ContactoForm';
import { ListaContactos } from './ListaContactos';

interface Props { ruta: string; cliente: Cliente; contactos: Contacto[]; puntos: Punto[];
  /** Ya guardado: solo se mira. */
  cerrado: (contacto: Contacto) => boolean;
  /** Puntos a los que se puede agregar un contacto: null = a cualquiera; vacío = a ninguno. */
  destinos: Punto[] | null;
  /** Lo que le permitió un administrador. */
  agrega: boolean; cambia: boolean; quita: boolean; alCambiar: () => void }

/** Personas con las que se coordina. Se guarda por separado de la ubicación y las fotos. */
export function PanelContactos({ ruta, cliente, contactos, puntos, cerrado, destinos, agrega, cambia, quita, alCambiar }: Props) {
  const { exito, error, preguntar } = useAvisos();
  const [editado, setEditado] = useState<Contacto | 'nuevo' | null>(null);
  const abierto = editado ?? (contactos.length === 0 && agrega ? 'nuevo' : null);

  async function quitar(contacto: Contacto) {
    if (contacto.id < 0) { await descartar(-contacto.id); return; }
    if (!await preguntar({ titulo: 'Quitar contacto', texto: `${contacto.nombre} dejará de aparecer. Su historial se conserva.`, accion: 'Quitar', peligro: true })) return;
    try { await api(`${ruta}/contactos/${contacto.id}`, { metodo: 'DELETE', cuerpo: { equipo: await equipoActual() } }); exito('Contacto retirado'); } catch (reason) { error(reason); }
    alCambiar();
  }

  if (abierto) {
    return <ContactoForm key={abierto === 'nuevo' ? 0 : abierto.id} ruta={ruta} cliente={cliente} puntos={puntos} destinos={abierto === 'nuevo' ? destinos : null} contacto={abierto === 'nuevo' ? null : abierto} contactos={contactos}
      alCancelar={contactos.length > 0 ? () => setEditado(null) : null} alGuardar={() => { setEditado(null); alCambiar(); }} />;
  }
  return (
    <>
      {contactos.length === 0 && <Cerrado>No tienes permiso para agregar contactos. Pídelo a un administrador.</Cerrado>}
      {contactos.some(cerrado) && <Cerrado>Ya está guardado. Podrás cambiarlo si te piden una corrección.</Cerrado>}
      <ListaContactos contactos={contactos} puntos={puntos} acciones={(contacto) => !cerrado(contacto) && (
        <>
          {contacto.porSubir && <span className="marca marca--pendiente"><i className="pi pi-cloud-upload" aria-hidden="true" /> Por subir</span>}
          {!contacto.porSubir && cambia && <Button text icon="pi pi-pencil" aria-label={`Editar a ${contacto.nombre}`} onClick={() => setEditado(contacto)} />}
          {(quita || contacto.porSubir) && <Button text icon="pi pi-trash" aria-label={`Quitar a ${contacto.nombre}`} onClick={() => void quitar(contacto)} />}
        </>
      )} />
      {agrega && destinos?.length !== 0 && <Button severity="secondary" icon="pi pi-plus" label={destinos?.length === 1 ? `Agregar el contacto de ${destinos[0]!.nombre}` : 'Agregar otro contacto'} onClick={() => setEditado('nuevo')} />}
    </>
  );
}
