import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

import { nombreCorto } from '../../../compartido/formato/nombre';
import { fechaHora } from '../../../compartido/formato/fechas';
import { AbrirEnMaps } from '../../../compartido/mapas/AbrirEnMaps';
import { MapaPunto } from '../../puntosEntrega/componentes/MapaPunto';
import { SIN_DIRECCION } from '../../puntosEntrega/servicios/puntos.service';
import type { Punto } from '../tipos/cliente';
import { nombresDe, pedidosDe } from '../utilidades/correccion';
import { ESTADO } from '../utilidades/pendientes';

interface Props {
  punto: Punto; varios: boolean; conFotos: boolean;
  /** Mapa editable; null = solo se mira. */
  mapa: ReactNode;
  /** Con varios puntos, cada uno se mueve en su propia pestaña. */
  mover: boolean;
}

/** El lugar de un punto de entrega: dirección, mapa y cómo recibe. */
export function RevisionPunto({ punto, varios, conFotos, mapa, mover }: Props) {
  const { latitude, longitude } = punto;
  const diferencia = punto.evaluacion?.estado === 'REVISAR' ? punto.evaluacion.motivos : [];
  const falta = [latitude === null && 'la ubicación', !conFotos && 'una fotografía'].filter(Boolean).join(' y ');
  const datos = [['Referencia', punto.referencia], ['Horario de visita', punto.horario], ['Indicaciones', punto.notas]].filter(([, valor]) => valor);

  return (
    <section className="revision__punto">
      <div className="bloque__cabecera"><h2>{varios ? `Ubicación de entrega: ${punto.nombre}` : 'Ubicación de entrega'}</h2>{varios && <span className={`marca marca--${ESTADO[punto.estado].tono}`}>{ESTADO[punto.estado].texto}</span>}</div>
      {/* El mapa editable ya muestra la dirección, y al mover el marcador esta quedaría atrasada */}
      {!(mapa && latitude !== null) && <p>{[punto.direccion === SIN_DIRECCION ? 'Sin dirección registrada' : punto.direccion, punto.distrito && !punto.direccion.includes(punto.distrito) && punto.distrito].filter(Boolean).join(', ')}</p>}
      {!mapa && diferencia.length > 0 && (
        <div className="aviso-ubicacion" role="note">
          <strong><i className="pi pi-exclamation-triangle" aria-hidden="true" /> El marcador no corresponde a la dirección</strong>
          <ul>{diferencia.map((motivo) => <li key={motivo}>{motivo}</li>)}</ul>
          <p>Quien lo guardó indicó que el marcador está bien. Compruébalo con las fotos.</p>
        </div>
      )}
      {punto.estado === 'OBSERVADO' && punto.observacion && <p className="revision__observacion"><strong>Corrección solicitada en {nombresDe(pedidosDe(punto))}:</strong> {punto.observacion}</p>}
      {mapa ?? (latitude !== null && longitude !== null ? (
        <MapaPunto punto={{ latitude, longitude }} centro={null} etiqueta={punto.nombre === 'Local' ? undefined : punto.nombre} />
      ) : <p className="revision__vacio"><i className="pi pi-map-marker" aria-hidden="true" /> El vendedor todavía no marcó la ubicación</p>)}
      {datos.length > 0 && <dl className="revision__datos">{datos.map(([nombre, valor]) => <div key={nombre}><dt>{nombre}</dt><dd>{valor}</dd></div>)}</dl>}
      <p className="revision__enlaces">
        {latitude !== null && <AbrirEnMaps latitude={latitude} longitude={longitude!} />}
        {mover && <Link className="revision__enlace" to={`?editar=ubicacion&punto=${punto.id}`}>Mover la ubicación</Link>}
      </p>
      <p className="revision__detalle">Actualizado por {nombreCorto(punto.modificadoPor)}, {fechaHora(punto.modificado)}</p>
      {punto.estado === 'BORRADOR' && <p className="revision__detalle">Para revisarlo falta {falta || 'que se confirme'}.</p>}
    </section>
  );
}
