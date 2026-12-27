import { useState, type ReactNode } from 'react';

import { FotoGuardada } from '../../../compartido/plantilla/FotoGuardada';
import { nombreCorto } from '../../../compartido/formato/nombre';
import { cuenta, fechaHora } from '../../../compartido/formato/fechas';
import { TarjetaContacto } from '../../contactos/componentes/TarjetaContacto';
import { PanelUbicacion } from '../../puntosEntrega/componentes/PanelUbicacion';
import { nombreFoto } from '../../puntosEntrega/utilidades/tipos-foto';
import type { Cliente, Contacto, Foto, Punto } from '../tipos/cliente';
import { DatosErp } from './DatosErp';
import { useSesion } from '../../acceso/contexto/SesionContext';
import { Historial } from './Historial';
import { RevisionAcciones, seRevisa } from './RevisionAcciones';
import { RevisionPunto } from './RevisionPunto';
import { VersionesFotos } from './VersionesFotos';

const PESTANAS = [['datos', 'Datos'], ['historial', 'Historial'], ['origen', 'Origen']] as const;

interface Props { ruta: string; version: number; cliente: Cliente; puntos: Punto[]; fotos: Foto[]; contactos: Contacto[]; editar: boolean;
  /** Aprueba, observa y ve las versiones anteriores de las fotos. */
  revisor: boolean; alCambiar: () => void;
  /** Otros botones, a la izquierda del pie. */
  acciones?: ReactNode }

function Fotos({ titulo, fotos }: { titulo: string; fotos: Foto[] }) {
  // Casi siempre las sube la misma persona: se dice una vez
  const autor = fotos.every(({ subidaPor }) => subidaPor === fotos[0]!.subidaPor) ? nombreCorto(fotos[0]?.subidaPor ?? '') : null;
  return (
    <section>
      <div className="revision__titulo"><h2>{titulo}</h2>{fotos.length > 0 && <small>{cuenta(fotos.length, 'foto', 'fotos')}</small>}</div>
      {fotos.length === 0 ? <p className="revision__vacio"><i className="pi pi-image" aria-hidden="true" /> Sin fotografías</p> : (
        <ul className="revision__fotos">
          {fotos.map((foto) => (
            <li key={foto.id}><FotoGuardada src={foto.url ?? `/api/fotos/${foto.id}`} alt={nombreFoto(foto.tipo)} /><strong>{nombreFoto(foto.tipo)}</strong><small>{!autor && `${nombreCorto(foto.subidaPor)}, `}{fechaHora(foto.subida)}</small></li>
          ))}
        </ul>
      )}
      {autor && <p className="revision__autor">Subidas por {autor}</p>}
    </section>
  );
}

/** El lugar a la izquierda; fotos, contacto, historial y datos de origen a la derecha; la decisión al pie. Para el supervisor, distribución y el administrador. */
export function FichaRevision({ ruta, version, cliente, puntos, fotos, contactos, editar, revisor, alCambiar, acciones }: Props) {
  // Al guardar o descartar, el mapa vuelve a empezar desde lo guardado
  const [vuelta, setVuelta] = useState(0);
  const [pestana, setPestana] = useState<typeof PESTANAS[number][0]>('datos');
  const varios = puntos.length > 1;
  const fotosDe = (punto: Punto) => fotos.filter(({ puntoId }) => puntoId === punto.id);
  const { puede } = useSesion();
  const veHistorial = puede('HISTORIAL');
  const porRevisar = puntos.filter((punto) => seRevisa(punto) && (puede('CORREGIR') || (puede('APROBAR') && punto.estado === 'CONFIRMADO')));
  const mueve = ({ latitude }: Punto) => editar && puede(latitude === null ? 'UBI_CREAR' : 'UBI_CAMBIAR');
  const reiniciar = () => setVuelta((antes) => antes + 1);
  const panel = (punto: Punto) => (
    <PanelUbicacion key={vuelta} compacto ruta={ruta} cliente={cliente} punto={punto} varios={false} alGuardar={() => { reiniciar(); alCambiar(); }} alDescartar={reiniciar} />
  );
  return (
    <div className="revision">
      <div className="revision__principal">
        {puntos.length === 0 && (
          <section className="revision__punto">
            <div className="bloque__cabecera"><h2>Ubicación de entrega</h2><span className="marca marca--sin-registrar">Sin registrar</span></div>
            <p className="revision__vacio"><i className="pi pi-map-marker" aria-hidden="true" /> Todavía no hay ubicación ni fotos.{editar && ' Para registrarlas usa «Editar datos».'}</p>
          </section>
        )}
        {puntos.map((punto) => <RevisionPunto key={punto.id} cliente={cliente} punto={punto} varios={varios} conFotos={fotosDe(punto).length > 0} mapa={mueve(punto) && !varios ? panel(punto) : null} mover={mueve(punto) && varios} />)}
      </div>
      <div className="revision__lado">
        <div className="revision__pestanas" role="tablist" aria-label="Información del cliente">
          {PESTANAS.filter(([id]) => id !== 'historial' || veHistorial).map(([id, texto]) => <button key={id} type="button" role="tab" id={`revision-${id}`} aria-selected={pestana === id} aria-controls="revision-panel" onClick={() => setPestana(id)}>{texto}</button>)}
        </div>
        <div id="revision-panel" className="revision__panel" role="tabpanel" aria-labelledby={`revision-${pestana}`}>
          {pestana === 'datos' && (
            <>
              {puntos.length === 0 ? <Fotos titulo="Fotografías" fotos={[]} /> : puntos.map((punto) => <Fotos key={punto.id} titulo={varios ? `Fotografías: ${punto.nombre}` : 'Fotografías'} fotos={fotosDe(punto)} />)}
              <section>
                <div className="revision__titulo"><h2>{contactos.length > 1 ? 'Contactos' : 'Contacto'}</h2></div>
                {contactos.length > 0 ? contactos.map((contacto) => <TarjetaContacto key={contacto.id} contacto={contacto} lugar={varios ? puntos.find(({ id }) => id === contacto.puntoId)?.nombre : undefined} />) : <p className="bloque__nota">Todavía no hay una persona de contacto.</p>}
              </section>
            </>
          )}
          {pestana === 'historial' && veHistorial && <><Historial ruta={ruta} version={version} />{revisor && <VersionesFotos ruta={ruta} version={version} />}</>}
          {pestana === 'origen' && <DatosErp cliente={cliente} />}
        </div>
      </div>
      {(acciones || porRevisar.length > 0) && (
        <footer className={`revision__pie ${porRevisar.some(({ estado }) => estado === 'CONFIRMADO') ? 'revision__pie--fijo' : ''}`}>
          {acciones && <div className="revision__otras">{acciones}</div>}
          {porRevisar.map((punto) => <RevisionAcciones key={punto.id} ruta={ruta} punto={punto} varios={varios} alCambiar={alCambiar} />)}
        </footer>
      )}
    </div>
  );
}
