import { useState } from 'react';
import { Button } from 'primereact/button';
import { Dialog } from 'primereact/dialog';
import { InputTextarea } from 'primereact/inputtextarea';

import { api } from '../../../compartido/api/api';
import { useAvisos } from '../../../compartido/avisos/AvisosContext';
import { escribir } from '../../../compartido/formulario/escribir';
import { equipoActual } from '../../../compartido/mapas/ubicacion';
import { useEquipoListo } from '../../../compartido/mapas/useEquipoListo';
import { useSesion } from '../../acceso/contexto/SesionContext';
import type { Apartado, Punto } from '../tipos/cliente';
import { APARTADOS } from '../utilidades/correccion';

/** Lo que ya se puede aprobar u observar. */
export const seRevisa = (punto: Punto): boolean => !punto.porSubir && (punto.estado === 'CONFIRMADO' || punto.estado === 'VALIDADO');

/** La decisión sobre un punto. Con varios puntos se dice de cuál es. */
export function RevisionAcciones({ ruta, punto, varios, alCambiar }: { ruta: string; punto: Punto; varios: boolean; alCambiar: () => void }) {
  const { exito, error } = useAvisos();
  const { puede } = useSesion();
  useEquipoListo();
  const [ocupado, setOcupado] = useState(false);
  const [observando, setObservando] = useState(false);
  const [apartados, setApartados] = useState<Apartado[]>([]);
  const [observacion, setObservacion] = useState('');

  async function revisar(valida: boolean) {
    setOcupado(true);
    try {
      await api(`${ruta}/puntos/${punto.id}/revision`, { metodo: 'POST', cuerpo: { version: punto.version, valida, ...(valida ? { observacion: null } : { observacion, apartados }), equipo: await equipoActual() } });
      exito(valida ? 'Registro aprobado' : 'Corrección solicitada');
      setObservando(false);
    } catch (reason) { error(reason); }
    setOcupado(false);
    alCambiar();
  }

  return (
    <div className="revision__acciones" role="group" aria-label={`Revisión de ${punto.nombre}`}>
      {varios && <strong>{punto.nombre}</strong>}
      {puede('CORREGIR') && <Button outlined severity="danger" label="Solicitar corrección" disabled={ocupado} onClick={() => setObservando(true)} />}
      {punto.estado === 'CONFIRMADO' && puede('APROBAR') && <Button outlined icon="pi pi-check" className="revision__aprobar" label="Aprobar registro" loading={ocupado && !observando} onClick={() => void revisar(true)} />}
      <Dialog header="Solicitar corrección" visible={observando} onHide={() => setObservando(false)} draggable={false} className="ventana"
        footer={<Button label="Enviar al vendedor" loading={ocupado} disabled={!observacion.trim() || apartados.length === 0} onClick={() => void revisar(false)} />}>
        <fieldset className="correccion__apartados">
          <legend>¿Qué apartado?</legend>
          <div className="pildoras">
            {APARTADOS.map(({ id, texto, icono }) => (
              <button key={id} type="button" className="pildora" aria-pressed={apartados.includes(id)} onClick={() => setApartados(apartados.includes(id) ? apartados.filter((uno) => uno !== id) : [...apartados, id])}><i className={`pi ${icono}`} aria-hidden="true" /> {texto}</button>
            ))}
          </div>
          <small>El vendedor solo podrá cambiar lo que marques.</small>
        </fieldset>
        <div className="campo">
          <label htmlFor={`observacion-${punto.id}`}>¿Qué hay que corregir?</label>
          <InputTextarea id={`observacion-${punto.id}`} value={observacion} {...escribir('texto', setObservacion)} rows={3} autoResize maxLength={500} placeholder="Ejemplo: el marcador está en la otra cuadra" />
        </div>
      </Dialog>
    </div>
  );
}
