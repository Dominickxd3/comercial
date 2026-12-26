import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from 'primereact/button';
import { OverlayPanel } from 'primereact/overlaypanel';

import { cuenta, fechaHora } from '../../../compartido/formato/fechas';
import { ABRIR_CAMPANA, useTiempoReal } from '../contexto/TiempoRealContext';
import { destinoDe } from '../utilidades/destino';
import { iconoDe } from '../utilidades/icono';
import { fijarSonido, sonar, sonidoActivo } from '../utilidades/sonido';

/** Botón de notificaciones con las últimas 30 y el control del sonido. */
export function Campana({ className }: { className: string }) {
  const { novedades, sinVer, incompletos, enVivo, marcarVistas } = useTiempoReal();
  const panel = useRef<OverlayPanel>(null);
  const boton = useRef<HTMLButtonElement>(null);
  // Hay una en la barra lateral y otra en la del celular: responde la que se ve
  useEffect(() => {
    const abrir = () => window.setTimeout(() => { if (boton.current?.offsetParent) panel.current?.show(null, boton.current); });
    window.addEventListener(ABRIR_CAMPANA, abrir);
    return () => window.removeEventListener(ABRIR_CAMPANA, abrir);
  }, []);
  const [sonido, setSonido] = useState(sonidoActivo);
  const alternar = () => { fijarSonido(!sonido); setSonido(!sonido); if (!sonido) sonar(false); };
  return (
    <>
      <button ref={boton} type="button" className={`${className} campana`} aria-haspopup="dialog" title="Notificaciones" aria-label={sinVer ? `Notificaciones: ${sinVer} sin ver` : 'Notificaciones'} onClick={(event) => panel.current?.toggle(event)}>
        <span className="campana__icono"><i className="pi pi-bell" aria-hidden="true" />{sinVer > 0 && <b key={sinVer}>{sinVer > 9 ? '9+' : sinVer}</b>}</span>
      </button>
      <OverlayPanel ref={panel} className="novedades" onHide={marcarVistas}>
        <header>
          <strong>Notificaciones</strong>
          <small className={enVivo ? 'novedades__vivo' : ''}>{enVivo ? 'En vivo' : 'Reconectando…'}</small>
          <Button type="button" text icon={`pi ${sonido ? 'pi-volume-up' : 'pi-volume-off'}`} aria-label={sonido ? 'Silenciar los avisos' : 'Activar el sonido'} title={sonido ? 'Silenciar' : 'Activar sonido'} onClick={alternar} />
        </header>
        {incompletos > 0 && <Link to="/clientes" state={{ filtros: { filtro: 'incompletos' } }} className="novedades__incompletos" onClick={() => panel.current?.hide()}><i className="pi pi-exclamation-circle" aria-hidden="true" /> {cuenta(incompletos, 'cliente empezado sin terminar', 'clientes empezados sin terminar')} <i className="pi pi-chevron-right" aria-hidden="true" /></Link>}
        {novedades.length === 0 ? <p className="novedades__vacio">Aquí verás los clientes nuevos y las observaciones.</p> : (
          <ul>
            {novedades.map((novedad) => {
              const { a, filtros, texto } = destinoDe(novedad);
              return (
                <li key={novedad.id}>
                  <Link to={a} state={filtros && { filtros }} onClick={() => panel.current?.hide()}>
                    <span className={`icono-nivel icono-nivel--${novedad.nivel}`}><i className={`pi ${iconoDe(novedad)}`} aria-hidden="true" /></span>
                    <span className="novedades__texto"><strong>{novedad.titulo}</strong><span>{novedad.texto}</span><small>{fechaHora(novedad.fecha)}</small><em>{texto} <i className="pi pi-arrow-right" aria-hidden="true" /></em></span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </OverlayPanel>
    </>
  );
}
