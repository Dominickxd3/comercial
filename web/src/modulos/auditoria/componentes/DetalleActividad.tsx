import { useNavigate } from 'react-router-dom';
import { Button } from 'primereact/button';
import { Image } from 'primereact/image';

import { fechaHora } from '../../../compartido/formato/fechas';
import { MapaMarcas, type Marca } from '../../../compartido/mapas/MapaMarcas';
import { VentanaFlotante } from '../../../compartido/plantilla/VentanaFlotante';
import type { Rol } from '../../acceso/contexto/SesionContext';
import { ROL } from '../../administracion/servicios/tipos';
import { type Actividad, describir, dispositivo, lejos, metros, sinUbicacion } from '../utilidades/eventos';

const PERSONA = '#1d4ed8';
const PUNTO = '#000000';

/** Quién, qué, desde dónde y qué cambió. */
export function DetalleActividad({ actividad, alCerrar, alFiltrarCliente }: { actividad: Actividad; alCerrar: () => void; alFiltrarCliente: (id: number) => void }) {
  const navegar = useNavigate();
  const { clienteId, latitude, longitude, puntoLatitude, puntoLongitude, precisionM, distanciaM, diferencias, detalle } = actividad;
  const { texto, tono } = describir(actividad);
  const motivo = sinUbicacion(actividad);
  const equipo: Marca | null = latitude !== null && longitude !== null ? { id: 'equipo', latitude, longitude, titulo: actividad.persona ?? 'Equipo', color: PERSONA, margenM: precisionM } : null;
  const punto: Marca | null = puntoLatitude !== null && puntoLongitude !== null ? { id: 'punto', latitude: puntoLatitude, longitude: puntoLongitude, titulo: 'Punto de entrega', color: PUNTO } : null;
  const datos: [string, string | null][] = [
    ['Cliente', actividad.cliente], ['Punto', actividad.punto], ['Fecha y hora', fechaHora(actividad.fecha)], ['Hecho por', actividad.autor], ['Detalle', detalle],
    ['Dispositivo', actividad.navegador && dispositivo(actividad.navegador)], ['IP', actividad.ip],
    ['Precisión GPS', precisionM === null ? null : `± ${metros(precisionM)}`], ['Distancia al cliente', distanciaM === null ? null : metros(distanciaM)],
  ];
  return (
    <VentanaFlotante alCerrar={alCerrar} titulo="Detalle de actividad">
      <section className="seccion">
        <div><span className={`marca marca--${tono}`}>{texto}</span></div>
        <div className="rejilla__dos"><h2>{actividad.persona ?? actividad.cuenta ?? 'Cuenta desconocida'}</h2>
          <small>{[actividad.rol && (ROL[actividad.rol as Rol] ?? actividad.rol), actividad.cartera].filter(Boolean).join(' · ') || actividad.cuenta}</small></div>
        <dl className="fichero">{datos.filter(([, valor]) => valor).map(([nombre, valor]) => <div key={nombre}><dt>{nombre}</dt><dd>{valor}{nombre === 'Distancia al cliente' && lejos(actividad) && <> <span className="marca marca--pendiente">Lejos del punto</span></>}</dd></div>)}</dl>
        {clienteId !== null && <div className="pildoras"><Button size="small" severity="secondary" label="Abrir cliente" onClick={() => navegar(`/clientes/${clienteId}`)} /><Button size="small" text label="Ver toda su actividad" onClick={() => alFiltrarCliente(clienteId)} /></div>}
      </section>
      {diferencias.length > 0 && (
        <section className="seccion">
          <h2>Cambios realizados</h2>
          <table className="cambios"><thead><tr><th>Dato</th><th>Anterior</th><th>Nuevo</th></tr></thead>
            <tbody>{diferencias.map(({ campo, antes, despues }) => <tr key={campo}><th scope="row">{campo}</th><td>{antes ?? 'Sin dato'}</td><td className="cambios__nuevo">{despues ?? 'Sin dato'}</td></tr>)}</tbody></table>
        </section>
      )}
      {actividad.fotoId && <section className="seccion"><h2>Fotografía</h2><Image src={`/api/fotos/${actividad.fotoId}`} alt="Fotografía de este evento" preview className="actividad__foto" /></section>}
      <section className="seccion">
        <h2>Dónde realizó la actividad</h2>
        {motivo && <p className="actividad__motivo"><i className="pi pi-map-marker" aria-hidden="true" /> {motivo}</p>}
        {equipo && (
          <>
            <MapaMarcas marcas={[equipo]} />
            <div className="actividad__pie"><span>{equipo.latitude.toFixed(6)}, {equipo.longitude.toFixed(6)}</span>
              <a className="p-button p-button-secondary p-button-sm" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${equipo.latitude},${equipo.longitude}`}><i className="pi pi-external-link" aria-hidden="true" />&nbsp;Abrir en Google Maps</a></div>
          </>
        )}
      </section>
      {equipo && punto && (
        <section className="seccion">
          <h2>Ubicaciones comparadas</h2>
          <MapaMarcas marcas={[punto, equipo]} />
          <p className="leyenda"><span><i style={{ '--color': PUNTO } as object} /> Punto de entrega</span><span><i style={{ '--color': PERSONA } as object} /> Persona y margen del GPS</span>{distanciaM !== null && <strong>A {metros(distanciaM)}</strong>}</p>
        </section>
      )}
    </VentanaFlotante>
  );
}
