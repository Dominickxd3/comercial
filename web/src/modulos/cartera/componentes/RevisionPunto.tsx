import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Button } from 'primereact/button';
import { Dialog } from 'primereact/dialog';
import { Image } from 'primereact/image';
import { InputTextarea } from 'primereact/inputtextarea';

import { escribir } from '../../../compartido/formulario/escribir';
import { AbrirEnMaps } from '../../../compartido/mapas/AbrirEnMaps';
import { api } from '../../../compartido/api/api';
import { equipoActual } from '../../../compartido/mapas/ubicacion';
import { useAvisos } from '../../../compartido/avisos/AvisosContext';
import { fechaHora } from '../../../compartido/formato/fechas';
import { MapaPunto } from '../../puntosEntrega/componentes/MapaPunto';
import { SIN_DIRECCION } from '../../puntosEntrega/servicios/puntos.service';
import { nombreFoto } from '../../puntosEntrega/utilidades/tipos-foto';
import type { Foto, Punto } from '../tipos/cliente';
import { ESTADO } from '../utilidades/pendientes';

interface Props {
  ruta: string; punto: Punto; fotos: Foto[]; alCambiar: () => void; revisor: boolean;
  /** Mapa editable; null = solo se mira. */
  mapa: ReactNode;
  /** Con varios puntos, cada uno se mueve en su propia pestaña. */
  mover: boolean;
}

/** Un punto de entrega para revisar: lugar, fotos y la decisión. */
export function RevisionPunto({ ruta, punto, fotos, alCambiar, revisor, mapa, mover }: Props) {
  const { exito, error } = useAvisos();
  const [ocupado, setOcupado] = useState(false);
  const [observando, setObservando] = useState(false);
  const [observacion, setObservacion] = useState('');
  const { latitude, longitude } = punto;
  const diferencia = punto.evaluacion?.estado === 'REVISAR' ? punto.evaluacion.motivos : [];
  const falta = [latitude === null && 'la ubicación', fotos.length === 0 && 'una fotografía'].filter(Boolean).join(' y ');

  async function revisar(valida: boolean) {
    setOcupado(true);
    try {
      await api(`${ruta}/puntos/${punto.id}/revision`, { metodo: 'POST', cuerpo: { version: punto.version, valida, observacion: valida ? null : observacion, equipo: await equipoActual() } });
      exito(valida ? 'Registro aprobado' : 'Corrección solicitada');
      setObservando(false);
    } catch (reason) { error(reason); }
    setOcupado(false);
    alCambiar();
  }

  return (
    <section className="revision__punto">
      <div className="bloque__cabecera"><h2>{punto.nombre === 'Local' ? 'Punto de entrega' : `Punto de entrega: ${punto.nombre}`}</h2><span className={`marca marca--${ESTADO[punto.estado].tono}`}>{ESTADO[punto.estado].texto}</span></div>
      <p>{[punto.direccion === SIN_DIRECCION ? 'Sin dirección registrada' : punto.direccion, punto.distrito && !punto.direccion.includes(punto.distrito) && punto.distrito].filter(Boolean).join(' — ')}</p>
      {punto.referencia && <p className="revision__detalle">Referencia: {punto.referencia}</p>}
      {punto.horario && <p className="revision__detalle">Recibe: {punto.horario}</p>}
      {punto.notas && <p className="revision__detalle">Observaciones: {punto.notas}</p>}
      {!mapa && diferencia.length > 0 && (
        <div className="aviso-ubicacion" role="note">
          <strong><i className="pi pi-exclamation-triangle" aria-hidden="true" /> El marcador no corresponde a la dirección</strong>
          <ul>{diferencia.map((motivo) => <li key={motivo}>{motivo}</li>)}</ul>
          <p>Quien lo guardó indicó que el marcador está bien. Compruébalo con las fotos.</p>
        </div>
      )}
      {punto.estado === 'OBSERVADO' && punto.observacion && <p className="revision__observacion"><strong>Corrección solicitada:</strong> {punto.observacion}</p>}
      {mapa ?? (latitude !== null && longitude !== null ? (
          <MapaPunto punto={{ latitude, longitude }} centro={null} etiqueta={punto.nombre === 'Local' ? undefined : punto.nombre} />
      ) : <p className="revision__vacio"><i className="pi pi-map-marker" aria-hidden="true" /> El vendedor todavía no marcó la ubicación</p>)}
      <p className="revision__enlaces">
        {latitude !== null && <AbrirEnMaps latitude={latitude} longitude={longitude!} />}
        {mover && <Link className="revision__enlace" to={`?editar=ubicacion&punto=${punto.id}`}>Mover la ubicación</Link>}
      </p>

      <h3>Evidencias fotográficas</h3>
      {fotos.length === 0 ? <p className="revision__vacio"><i className="pi pi-camera" aria-hidden="true" /> Sin fotografías</p> : (
        <ul className="revision__fotos">
          {fotos.map((foto) => (
            <li key={foto.id}><Image src={foto.url ?? `/api/fotos/${foto.id}`} alt={nombreFoto(foto.tipo)} preview loading="lazy" /><span>{nombreFoto(foto.tipo)}</span><small>{foto.subidaPor}, {fechaHora(foto.subida)}</small></li>
          ))}
        </ul>
      )}
      <p className="revision__detalle">Actualizado por {punto.modificadoPor}, {fechaHora(punto.modificado)}</p>
      {punto.estado === 'BORRADOR' && <p className="revision__detalle">Para revisarlo falta {falta || 'que se confirme'}.</p>}
      {revisor && !punto.porSubir && (punto.estado === 'CONFIRMADO' || punto.estado === 'VALIDADO') && (
        <div className={`revision__acciones ${punto.estado === 'CONFIRMADO' ? 'revision__acciones--fija' : ''}`}>
          <Button outlined severity="danger" label="Solicitar corrección" disabled={ocupado} onClick={() => setObservando(true)} />
          {punto.estado === 'CONFIRMADO' && <Button label="Aprobar registro" loading={ocupado && !observando} onClick={() => void revisar(true)} />}
        </div>
      )}

      <Dialog header="Solicitar corrección" visible={observando} onHide={() => setObservando(false)} draggable={false} className="ventana"
        footer={<Button label="Enviar al vendedor" loading={ocupado} disabled={!observacion.trim()} onClick={() => void revisar(false)} />}>
        <div className="campo">
          <label htmlFor={`observacion-${punto.id}`}>¿Qué hay que corregir?</label>
          <InputTextarea id={`observacion-${punto.id}`} value={observacion} {...escribir('texto', setObservacion)} rows={3} autoResize maxLength={500} placeholder="Ejemplo: el marcador está en la otra cuadra" />
        </div>
      </Dialog>
    </section>
  );
}
