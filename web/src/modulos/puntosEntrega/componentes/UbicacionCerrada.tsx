import { useMemo, useState } from 'react';
import { Button } from 'primereact/button';

import { Cerrado } from '../../cartera/componentes/Cerrado';
import type { Cliente, Punto } from '../../cartera/tipos/cliente';
import { direccionErp } from '../servicios/puntos.service';
import { DIAS, hora12, leerHorario } from '../utilidades/horario';
import { MapaPunto } from './MapaPunto';

const Dato = ({ nombre, valor }: { nombre: string; valor: string | null }) => (
  <div className="dato-fijo"><dt>{nombre}</dt><dd>{valor?.trim() || 'Sin indicar'}</dd></div>
);

/** La ubicación guardada, solo para mirar: la misma distribución del formulario, sin nada que se pueda cambiar. */
export function UbicacionCerrada({ cliente, punto, alContinuar }: { cliente: Cliente; punto: Punto; alContinuar: () => void }) {
  const [centrado, setCentrado] = useState(0);
  const { latitude, longitude } = punto;
  const marcador = useMemo(() => ({ latitude: latitude!, longitude: longitude! }), [latitude, longitude]);
  const referencial = direccionErp(cliente);
  const horario = leerHorario(punto.horario ?? '');
  return (
    <div className="ubicacion">
      <div className="ubicacion__buscar">
        <Cerrado>Ya está guardada. Podrás cambiarla si te piden una corrección.</Cerrado>
        {referencial && <p className="ubicacion__erp"><small>Dirección referencial</small>{referencial}</p>}
        <div className="ubicacion__lugar ubicacion__lugar--guardada">
          <i className="pi pi-map-marker" aria-hidden="true" />
          <div><strong>{punto.direccion}</strong><em>Guardada</em>
            <span><button type="button" onClick={() => setCentrado((valor) => valor + 1)}>Centrar ubicación</button></span></div>
        </div>
      </div>

      <div className="ubicacion__mapa"><MapaPunto punto={marcador} centro={null} centrado={centrado} etiqueta={punto.nombre === 'Local' ? undefined : punto.nombre} /></div>

      <dl className="ubicacion__datos">
        {punto.nombre !== 'Local' && <Dato nombre="Nombre del punto" valor={punto.nombre} />}
        <Dato nombre="Dirección" valor={punto.direccion} />
        <div className="ubicacion__distrito">
          <Dato nombre="Departamento" valor={punto.departamento} />
          <Dato nombre="Provincia" valor={punto.provincia} />
          <Dato nombre="Distrito" valor={punto.distrito} />
        </div>
        <Dato nombre="Referencia" valor={punto.referencia} />
      </dl>

      <div className="ubicacion__extra">
        {horario && punto.horario ? (
          <div className="horario">
            <strong className="horario__titulo">Horario de visita</strong>
            <ul className="horario__dias" aria-label="Días de visita">
              {DIAS.map((dia, i) => { const va = horario.dias.includes(i); return <li key={dia} className={va ? 'horario__dia--va' : undefined}><span aria-hidden="true">{dia.slice(0, 3)}</span><span className="sr-only">{dia}: {va ? 'sí' : 'no'}</span></li>; })}
            </ul>
            <dl className="horario__horas"><Dato nombre="Desde" valor={horario.desde && hora12(horario.desde)} /><Dato nombre="Hasta" valor={horario.hasta && hora12(horario.hasta)} /></dl>
          </div>
        ) : <dl className="horario"><Dato nombre="Horario de visita" valor={punto.horario} /></dl>}
        <dl className="horario"><Dato nombre="Observaciones" valor={punto.notas} /></dl>
      </div>

      <footer className="panel__pie"><p /><Button type="button" label="Continuar" icon="pi pi-arrow-right" iconPos="right" onClick={alContinuar} /></footer>
    </div>
  );
}
