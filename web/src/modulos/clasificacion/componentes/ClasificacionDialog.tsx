import { useState, type FormEvent } from 'react';
import { Button } from 'primereact/button';
import { Dialog } from 'primereact/dialog';
import { Message } from 'primereact/message';

import { api } from '../../../compartido/api/api';
import { equipoActual } from '../../../compartido/mapas/ubicacion';
import { useEquipoListo } from '../../../compartido/mapas/useEquipoListo';
import { useAvisos } from '../../../compartido/avisos/AvisosContext';
import type { ClienteBreve, DatosClasificacion } from '../tipos/clasificacion';
import { ElegirPrincipal } from './ElegirPrincipal';

const OPCIONES = [
  { tipo: 'DIRECTO', nombre: 'Directo', ayuda: 'Compra para su propio negocio' },
  { tipo: 'PRINCIPAL', nombre: 'Principal', ayuda: 'Puede tener varios terceros' },
  { tipo: 'TERCERO', nombre: 'Tercero', ayuda: 'Depende de un cliente principal' },
] as const;

interface Props { ruta: string; clienteId: number; datos: DatosClasificacion; alCerrar: () => void; alGuardar: () => void }

export function ClasificacionDialog({ ruta, clienteId, datos, alCerrar, alGuardar }: Props) {
  const { exito, error: mostrarError } = useAvisos();
  useEquipoListo();
  const [tipo, setTipo] = useState<string>(datos.tipo);
  const [principal, setPrincipal] = useState<ClienteBreve | null>(datos.principal);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function guardar(event: FormEvent) {
    event.preventDefault();
    setGuardando(true);
    setError(null);
    try {
      await api(`${ruta}/clasificacion`, { metodo: 'PUT', cuerpo: { tipo, principalId: tipo === 'TERCERO' ? principal?.id ?? null : null, equipo: await equipoActual() } });
      exito('Clasificación guardada');
      alGuardar();
    } catch (reason) {
      mostrarError(reason);
      setGuardando(false);
    }
  }

  return (
    <Dialog header="Clasificación del cliente" visible onHide={alCerrar} draggable={false} className="ventana clasificar"
      footer={<><Button type="button" text label="Cancelar" disabled={guardando} onClick={alCerrar} /><Button type="submit" form="clasificar" label={guardando ? 'Guardando…' : 'Guardar'} loading={guardando} disabled={!OPCIONES.some((opcion) => opcion.tipo === tipo)} /></>}>
      <form id="clasificar" className="ventana__campos" onSubmit={(event) => void guardar(event)}>
        <fieldset className="tipos">
          <legend>¿Qué tipo de cliente es?</legend>
          {OPCIONES.map((opcion) => (
            <label key={opcion.tipo} className="tipos__opcion">
              <input type="radio" name="tipo" value={opcion.tipo} checked={tipo === opcion.tipo} onChange={() => { setTipo(opcion.tipo); setError(null); }} />
              <span><strong>{opcion.nombre}</strong><small>{opcion.ayuda}</small></span>
            </label>
          ))}
        </fieldset>
        {tipo === 'TERCERO' && <ElegirPrincipal clienteId={clienteId} elegido={principal} alElegir={(uno) => { setPrincipal(uno); setError(null); }} />}
        {error && <Message severity="error" text={error} />}
      </form>
    </Dialog>
  );
}
