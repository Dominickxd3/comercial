import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from 'primereact/button';
import { Dialog } from 'primereact/dialog';

import { useAvisos } from '../../../compartido/avisos/AvisosContext';
import { cuenta, fechaHora } from '../../../compartido/formato/fechas';
import { useSinConexion } from '../contexto/SinConexionContext';
import { descartar, type Pendiente, reemplazar } from '../servicios/cola';
import './sin-conexion.scss';

const QUE = { PUNTO: 'Ubicación', FOTO: 'Fotografía', CONTACTO: 'Contacto' };

/** Aviso fijo arriba: sin conexión, subiendo o con algo que el servidor no aceptó. */
export function BarraConexion() {
  const { conectado, subiendo, pendientes, subir } = useSinConexion();
  const { preguntar } = useAvisos();
  const [abierto, setAbierto] = useState(false);
  const rechazados = pendientes.filter(({ error }) => error !== null);
  if (conectado && pendientes.length === 0) return null;

  async function quitar(pendiente: Pendiente) {
    if (await preguntar({ titulo: 'Descartar lo guardado', texto: `Se perderá ${QUE[pendiente.tipo].toLowerCase()} de ${pendiente.cliente}, que nunca llegó al servidor.`, accion: 'Descartar', peligro: true })) await descartar(pendiente.id);
  }
  const porSubir = cuenta(pendientes.length, 'registro por subir', 'registros por subir');
  const tono = !conectado ? 'sinred' : rechazados.length ? 'error' : 'subiendo';
  return (
    <>
      <div className={`conexion conexion--${tono}`} role="status">
        <i className={`pi ${!conectado ? 'pi-wifi' : rechazados.length ? 'pi-exclamation-circle' : 'pi-cloud-upload'}`} aria-hidden="true" />
        <p>{!conectado ? <><strong>Sin conexión.</strong> Puedes seguir registrando: se guarda en este equipo y se sube solo cuando vuelva.</>
          : rechazados.length ? `${cuenta(rechazados.length, 'registro no se pudo subir', 'registros no se pudieron subir')}. Revísalos.`
            : subiendo ? `Subiendo ${cuenta(pendientes.length, 'registro', 'registros')}…` : porSubir}</p>
        {pendientes.length > 0 && <button type="button" onClick={() => setAbierto(true)}>{!conectado ? porSubir : 'Ver'}</button>}
      </div>
      <Dialog header="Guardado en este equipo" visible={abierto && pendientes.length > 0} onHide={() => setAbierto(false)} draggable={false} className="ventana">
        <ul className="por-subir">
          {pendientes.map((pendiente) => (
            <li key={pendiente.id}>
              <div><strong>{QUE[pendiente.tipo]}</strong><Link to={pendiente.ruta} onClick={() => setAbierto(false)}>{pendiente.cliente}</Link><small>{fechaHora(new Date(pendiente.creado).toISOString())}</small>
                {pendiente.error && <p role="alert">{pendiente.error}</p>}</div>
              <span>
                {pendiente.error && <Button type="button" text size="small" label="Reintentar" disabled={!conectado} onClick={() => void reemplazar({ ...pendiente, error: null }).then(subir)} />}
                <Button type="button" text size="small" severity="danger" icon="pi pi-trash" aria-label={`Descartar ${QUE[pendiente.tipo]} de ${pendiente.cliente}`} disabled={subiendo} onClick={() => void quitar(pendiente)} />
              </span>
            </li>
          ))}
        </ul>
      </Dialog>
    </>
  );
}
