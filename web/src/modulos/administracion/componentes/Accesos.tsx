import { Button } from 'primereact/button';

import { fechaHora } from '../../../compartido/formato/fechas';
import { nombreCorto } from '../../../compartido/formato/nombre';
import { useSesion } from '../../acceso/contexto/SesionContext';
import { dispositivo } from '../../auditoria/utilidades/eventos';
import { useTiempoReal } from '../../tiempoReal/contexto/TiempoRealContext';
import { type Persona, ROL } from '../servicios/tipos';
import '../paginas/administracion.scss';

const Quien = ({ persona }: { persona: Persona }) => (
  <td className="rejilla__principal"><span className="rejilla__dos"><strong title={persona.nombre}>{nombreCorto(persona.nombre)}</strong><small>{persona.cuenta} · {ROL[persona.rol]}</small></span></td>
);

/** Quién tiene la sesión abierta, desde dónde, y si está mirando el portal en este momento. */
export function Sesiones({ personas, alCerrar }: { personas: Persona[]; alCerrar: (persona: Persona) => void }) {
  const { usuario } = useSesion();
  const enLinea = new Set(useTiempoReal().presentes.map(({ nombre }) => nombre));
  return (
    <section className="seccion">
      <h2>Sesiones activas</h2>
      {personas.length === 0 ? <p className="modulo__nota">Nadie tiene la sesión abierta.</p> : (
        <table className="rejilla">
          <thead><tr><th>Persona</th><th>Ingresó</th><th>Última actividad</th><th>Dispositivo</th><th>IP</th><th><span className="sr-only">Cerrar</span></th></tr></thead>
          <tbody>{personas.map((persona) => (
            <tr key={persona.id}>
              <Quien persona={persona} />
              <td data-titulo="Ingresó">{fechaHora(persona.ultimoIngreso)}</td>
              <td data-titulo="Última actividad">{enLinea.has(persona.nombre) ? <span className="en-linea">En línea</span> : fechaHora(persona.ultimaActividad)}</td>
              <td data-titulo="Dispositivo">{dispositivo(persona.navegador)}</td><td data-titulo="IP">{persona.ip ?? 'Sin dato'}</td>
              <td>{persona.cuenta === usuario?.cuenta ? <span className="marca">Eres tú</span> : <Button size="small" severity="danger" outlined label="Cerrar sesión" onClick={() => alCerrar(persona)} />}</td>
            </tr>
          ))}</tbody>
        </table>
      )}
    </section>
  );
}

export function Suspendidos({ personas, alHabilitar }: { personas: Persona[]; alHabilitar: (persona: Persona) => void }) {
  return (
    <section className="seccion">
      <h2>Accesos suspendidos o desactivados</h2>
      {personas.length === 0 ? <p className="modulo__nota">Nadie tiene el acceso suspendido.</p> : (
        <table className="rejilla">
          <thead><tr><th>Persona</th><th>Estado</th><th>Último ingreso</th><th><span className="sr-only">Habilitar</span></th></tr></thead>
          <tbody>{personas.map((persona) => (
            <tr key={persona.id}>
              <Quien persona={persona} />
              <td data-titulo="Estado"><span className={`marca ${persona.estado === 'SUSPENDIDO' ? 'marca--error' : ''}`}>{persona.estado === 'SUSPENDIDO' ? 'Suspendido' : 'Desactivado'}</span></td>
              <td data-titulo="Último ingreso">{fechaHora(persona.ultimoIngreso)}</td>
              <td><Button size="small" severity="secondary" label="Habilitar" onClick={() => alHabilitar(persona)} /></td>
            </tr>
          ))}</tbody>
        </table>
      )}
    </section>
  );
}
