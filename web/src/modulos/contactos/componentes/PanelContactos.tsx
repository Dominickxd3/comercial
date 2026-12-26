import { useState } from 'react';
import { Button } from 'primereact/button';

import { api } from '../../../compartido/api/api';
import { equipoActual } from '../../../compartido/mapas/ubicacion';
import { useAvisos } from '../../../compartido/avisos/AvisosContext';
import type { Cliente, Contacto, Punto } from '../../cartera/tipos/cliente';
import { descartar } from '../../sinConexion/servicios/cola';
import { ContactoForm } from './ContactoForm';
import { ListaContactos } from './ListaContactos';

interface Props { ruta: string; cliente: Cliente; contactos: Contacto[]; puntos: Punto[]; alCambiar: () => void }

/** Personas con las que se coordina. Se guarda por separado de la ubicación y las fotos. */
export function PanelContactos({ ruta, cliente, contactos, puntos, alCambiar }: Props) {
  const { exito, error, preguntar } = useAvisos();
  const [editado, setEditado] = useState<Contacto | 'nuevo' | null>(null);
  const abierto = editado ?? (contactos.length === 0 ? 'nuevo' : null);

  async function quitar(contacto: Contacto) {
    if (contacto.id < 0) { await descartar(-contacto.id); return; }
    if (!await preguntar({ titulo: 'Quitar contacto', texto: `${contacto.nombre} dejará de aparecer. Su historial se conserva.`, accion: 'Quitar', peligro: true })) return;
    try { await api(`${ruta}/contactos/${contacto.id}`, { metodo: 'DELETE', cuerpo: { equipo: await equipoActual() } }); exito('Contacto retirado'); } catch (reason) { error(reason); }
    alCambiar();
  }

  if (abierto) {
    return <ContactoForm key={abierto === 'nuevo' ? 0 : abierto.id} ruta={ruta} cliente={cliente} puntos={puntos} contacto={abierto === 'nuevo' ? null : abierto}
      alCancelar={contactos.length > 0 ? () => setEditado(null) : null} alGuardar={() => { setEditado(null); alCambiar(); }} />;
  }
  return (
    <>
      <ListaContactos contactos={contactos} puntos={puntos} acciones={(contacto) => (
        <>
          {contacto.porSubir && <span className="marca marca--pendiente"><i className="pi pi-cloud-upload" aria-hidden="true" /> Por subir</span>}
          {!contacto.porSubir && <Button text icon="pi pi-pencil" aria-label={`Editar a ${contacto.nombre}`} onClick={() => setEditado(contacto)} />}
          <Button text icon="pi pi-trash" aria-label={`Quitar a ${contacto.nombre}`} onClick={() => void quitar(contacto)} />
        </>
      )} />
      <Button severity="secondary" icon="pi pi-plus" label="Agregar otro contacto" onClick={() => setEditado('nuevo')} />
    </>
  );
}
