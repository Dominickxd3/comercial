import { useState } from 'react';
import { Button } from 'primereact/button';

import { useAvisos } from '../../../compartido/avisos/AvisosContext';
import { cuenta as contar, fechaHora } from '../../../compartido/formato/fechas';
import { nombreCorto } from '../../../compartido/formato/nombre';
import { iniciales } from '../../../compartido/plantilla/menu';
import { dispositivo } from '../../auditoria/utilidades/eventos';
import { aceptar, rechazar, type Solicitud } from '../servicios/solicitudes';

function detalle({ google, directa, carteras }: Solicitud): string {
  if (google) return 'Entra con Google: elige sus carteras';
  if (!directa) return 'No figura como trabajador vigente';
  return carteras > 0 ? `${contar(carteras, 'cartera', 'carteras')} en el ERP` : 'Sin carteras en el ERP';
}

/** Quiénes quisieron ingresar y todavía no tienen acceso, para resolverlo ahí mismo. `elegir` abre la ventana con sus datos puestos. */
export function SolicitudesAcceso({ solicitudes, elegir, alCambiar }: { solicitudes: Solicitud[]; elegir: (solicitud: Solicitud) => void; alCambiar: () => void }) {
  const { exito, error, preguntar } = useAvisos();
  const [ocupada, setOcupada] = useState<string | null>(null);
  if (solicitudes.length === 0) return null;

  const hacer = async (cuenta: string, tarea: () => Promise<unknown>, texto: string) => {
    setOcupada(cuenta);
    try { await tarea(); exito(texto); } catch (reason) { error(reason); }
    setOcupada(null);
    alCambiar();
  };
  const negar = async ({ cuenta, nombre }: Solicitud) => {
    if (await preguntar({ titulo: 'Rechazar solicitud', texto: `${nombreCorto(nombre)} (${cuenta}) no podrá ingresar. Si cambias de idea, usa «Dar acceso».`, accion: 'Rechazar', peligro: true })) {
      await hacer(cuenta, () => rechazar(cuenta), 'Solicitud rechazada');
    }
  };
  return (
    <section className="solicitudes" aria-labelledby="solicitudes-titulo">
      <h2 id="solicitudes-titulo"><i className="pi pi-user-plus" aria-hidden="true" /> {solicitudes.length === 1 ? '1 persona quiere ingresar' : `${solicitudes.length} personas quieren ingresar`}</h2>
      <ul>
        {solicitudes.map((una) => (
          <li key={una.cuenta}>
            <span className="persona"><span className="siglas" aria-hidden="true">{iniciales(una.nombre)}</span>
              <span className="solicitudes__dato"><strong title={una.nombre}>{nombreCorto(una.nombre)}</strong><small>{[una.cuenta, una.cargo].filter(Boolean).join(' · ')}</small></span></span>
            <span className="solicitudes__dato"><span>{detalle(una)}</span><small>{fechaHora(una.fecha)} · {dispositivo(una.navegador)}</small></span>
            <span className="solicitudes__botones">
              <Button type="button" text severity="danger" label="Rechazar" disabled={ocupada !== null} onClick={() => void negar(una)} />
              {una.directa && <Button type="button" text label="Elegir rol" disabled={ocupada !== null} onClick={() => elegir(una)} />}
              <Button type="button" icon="pi pi-check" label="Dar acceso" loading={ocupada === una.cuenta} disabled={ocupada !== null} title={una.directa ? 'Entrará como vendedor' : undefined}
                onClick={() => { if (una.directa) void hacer(una.cuenta, () => aceptar(una), `${nombreCorto(una.nombre)} ya puede ingresar como vendedor`); else elegir(una); }} />
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
