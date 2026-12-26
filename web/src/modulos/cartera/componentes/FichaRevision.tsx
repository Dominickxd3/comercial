import { useState } from 'react';

import { ListaContactos } from '../../contactos/componentes/ListaContactos';
import { PanelUbicacion } from '../../puntosEntrega/componentes/PanelUbicacion';
import type { Cliente, Contacto, Foto, Punto } from '../tipos/cliente';
import { DatosErp } from './DatosErp';
import { Historial } from './Historial';
import { RevisionPunto } from './RevisionPunto';
import { VersionesFotos } from './VersionesFotos';

interface Props { ruta: string; version: number; cliente: Cliente; puntos: Punto[]; fotos: Foto[]; contactos: Contacto[]; editar: boolean;
  /** Aprueba, observa y ve las versiones anteriores de las fotos. */
  revisor: boolean; alCambiar: () => void }

/** Todo el registro de un cliente en una sola vista, para el supervisor, distribución y el administrador. */
export function FichaRevision({ ruta, version, cliente, puntos, fotos, contactos, editar, revisor, alCambiar }: Props) {
  // Al guardar o descartar, el mapa vuelve a empezar desde lo guardado
  const [vuelta, setVuelta] = useState(0);
  const reiniciar = () => setVuelta((antes) => antes + 1);
  const panel = (punto: Punto | null) => (
    <PanelUbicacion key={vuelta} compacto ruta={ruta} cliente={cliente} punto={punto} varios={false} alGuardar={() => { reiniciar(); alCambiar(); }} alDescartar={reiniciar} />
  );
  return (
    <div className="revision">
      <div className="revision__principal">
        {puntos.length === 0 && (
          <section className="revision__punto">
            <div className="bloque__cabecera"><h2>Punto de entrega</h2><span className="marca marca--sin-registrar">Sin registrar</span></div>
            {editar ? panel(null) : <p className="revision__vacio"><i className="pi pi-map-marker" aria-hidden="true" /> El vendedor todavía no registró la ubicación ni las fotos</p>}
          </section>
        )}
        {puntos.map((punto) => <RevisionPunto key={punto.id} ruta={ruta} punto={punto} fotos={fotos.filter(({ puntoId }) => puntoId === punto.id)} alCambiar={alCambiar} revisor={revisor}
          mapa={editar && puntos.length === 1 ? panel(punto) : null} mover={editar && puntos.length > 1} />)}
        {revisor && <VersionesFotos ruta={ruta} version={version} />}
      </div>
      <div className="revision__lado">
        <section>
          <div className="bloque__cabecera"><h2>Información de contacto</h2><span className={`marca marca--${contactos.length ? 'listo' : 'sin-registrar'}`}>{contactos.length ? 'Registrado' : 'Sin registrar'}</span></div>
          {contactos.length > 0 ? <ListaContactos contactos={contactos} puntos={puntos} /> : <p className="bloque__nota">Todavía no hay una persona de contacto.</p>}
        </section>
        <section><div className="bloque__cabecera"><h2>Historial de cambios</h2></div><Historial ruta={ruta} version={version} /></section>
        <section><div className="bloque__cabecera"><h2>Datos de origen</h2></div><DatosErp cliente={cliente} /></section>
      </div>
    </div>
  );
}
