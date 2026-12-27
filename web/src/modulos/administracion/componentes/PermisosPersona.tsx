import { useState } from 'react';
import { Button } from 'primereact/button';
import { Checkbox } from 'primereact/checkbox';

import { api } from '../../../compartido/api/api';
import { useAvisos } from '../../../compartido/avisos/AvisosContext';
import { nombreCorto } from '../../../compartido/formato/nombre';
import { VentanaFlotante } from '../../../compartido/plantilla/VentanaFlotante';
import type { Permiso } from '../../acceso/contexto/SesionContext';
import { ROL } from '../servicios/tipos';
import { cambiar, gruposDe, type PersonaPermisos } from '../utilidades/permisos';

/** Lo que puede una persona, una fila por dato. No se aplica nada hasta guardar. */
export function PermisosPersona({ persona, listo, alCerrar, alGuardar }: { persona: PersonaPermisos; listo: boolean; alCerrar: () => void; alGuardar: () => void }) {
  const { exito, error } = useAvisos();
  const [elegidos, setElegidos] = useState<Permiso[]>(() => persona.permisos.filter(({ activo }) => activo).map(({ id }) => id));
  const [guardando, setGuardando] = useState(false);
  const delRol = persona.permisos.filter((uno) => uno.delRol).map(({ id }) => id);
  const cambios = persona.permisos.filter(({ id, activo }) => activo !== elegidos.includes(id)).length;
  const comoSuRol = persona.permisos.every(({ id }) => delRol.includes(id) === elegidos.includes(id));

  const bloqueado = guardando || !listo;

  async function guardar() {
    setGuardando(true);
    try {
      await api(`/administracion/permisos/${persona.id}`, { metodo: 'PUT', cuerpo: { permisos: elegidos } });
      exito(`Permisos de ${nombreCorto(persona.nombre)} guardados`);
      alGuardar();
    } catch (reason) { error(reason); setGuardando(false); }
  }

  return (
    <VentanaFlotante ancho="grande" alCerrar={alCerrar} titulo={<><strong>{nombreCorto(persona.nombre)}</strong><small>{ROL[persona.rol]}</small></>}>
      <div className="permisos">
        <div>
          {gruposDe(persona).map(({ titulo, icono, permisos }) => {
            const ids = permisos.map(({ id }) => id);
            const todos = cambiar(elegidos, ids, true).length === elegidos.length;
            return (
              <div key={titulo} className="permisos__fila" role="group" aria-label={titulo}>
                <div className="permisos__titulo"><strong><i className={`pi ${icono}`} aria-hidden="true" /> {titulo}</strong>
                  {ids.length > 1 && <button type="button" disabled={bloqueado} aria-label={`${todos ? 'Quitar' : 'Marcar'} todo: ${titulo}`} onClick={() => setElegidos(cambiar(elegidos, ids, !todos))}>{todos ? 'Quitar todo' : 'Marcar todo'}</button>}</div>
                <div className={`permisos__opciones ${permisos.length === 4 ? 'permisos__opciones--cuatro' : ''}`}>
                  {permisos.map(({ id, texto, nota, necesita }) => {
                    const cerrado = bloqueado || (necesita !== undefined && !elegidos.includes(necesita));
                    return (
                      <label key={id} htmlFor={`permiso-${id}`} className={cerrado ? 'permisos__opcion permisos__opcion--cerrada' : 'permisos__opcion'}>
                        <Checkbox inputId={`permiso-${id}`} checked={elegidos.includes(id)} disabled={cerrado} onChange={({ checked }) => setElegidos(cambiar(elegidos, [id], checked === true))} />
                        <span><strong>{texto}</strong><small>{nota}</small></span>
                      </label>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
        <p className="modulo__nota">Siempre ve los clientes de sus carteras.{persona.rol === 'VENDEDOR' && ' Lo que ya guardó solo lo cambia si le piden una corrección, y nunca aprueba lo suyo.'}</p>
        <div className="permisos__pie">
          <span role="status">{cambios > 0 && (cambios === 1 ? '1 cambio sin guardar' : `${cambios} cambios sin guardar`)}</span>
          {!comoSuRol && <Button type="button" text label="Restablecer" title="Volver a lo que trae su rol" disabled={bloqueado} onClick={() => setElegidos(delRol)} />}
          <Button type="button" label="Guardar" loading={guardando} disabled={cambios === 0 || !listo} onClick={() => void guardar()} />
        </div>
      </div>
    </VentanaFlotante>
  );
}
