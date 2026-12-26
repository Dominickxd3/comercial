import { useState, type FormEvent } from 'react';
import { AutoComplete } from 'primereact/autocomplete';
import { Button } from 'primereact/button';
import { Dialog } from 'primereact/dialog';
import { Message } from 'primereact/message';

import { limpiar } from '../../../compartido/formulario/escribir';
import { api, mensajeDe } from '../../../compartido/api/api';
import { equipoActual } from '../../../compartido/mapas/ubicacion';
import { useAvisos } from '../../../compartido/avisos/AvisosContext';
import type { ClienteBreve, DatosClasificacion } from '../tipos/clasificacion';

const OPCIONES = [
  { tipo: 'DIRECTO', nombre: 'Directo', ayuda: 'Compra para su propio negocio' },
  { tipo: 'PRINCIPAL', nombre: 'Principal', ayuda: 'Puede tener varios terceros' },
  { tipo: 'TERCERO', nombre: 'Tercero', ayuda: 'Depende de un cliente principal' },
] as const;

interface Props { ruta: string; clienteId: number; datos: DatosClasificacion; alCerrar: () => void; alGuardar: () => void }

export function ClasificacionDialog({ ruta, clienteId, datos, alCerrar, alGuardar }: Props) {
  const { exito } = useAvisos();
  const [tipo, setTipo] = useState<string>(datos.tipo);
  const [principal, setPrincipal] = useState<ClienteBreve | string | null>(datos.principal);
  const [opciones, setOpciones] = useState<ClienteBreve[]>([]);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function buscar(texto: string) {
    try {
      const { principales } = await api<{ principales: ClienteBreve[] }>(`/principales?${new URLSearchParams({ q: texto }).toString()}`);
      setOpciones(principales.filter(({ id }) => id !== clienteId));
    } catch (reason) { setOpciones([]); setError(mensajeDe(reason)); }
  }
  async function guardar(event: FormEvent) {
    event.preventDefault();
    if (tipo === 'TERCERO' && typeof principal === 'string' && principal.trim()) { setError('Elige al principal de la lista.'); return; }
    setGuardando(true);
    setError(null);
    try {
      await api(`${ruta}/clasificacion`, { metodo: 'PUT', cuerpo: { tipo, principalId: tipo === 'TERCERO' && principal && typeof principal === 'object' ? principal.id : null, equipo: await equipoActual() } });
      exito('Clasificación guardada');
      alGuardar();
    } catch (reason) {
      setError(mensajeDe(reason));
      setGuardando(false);
    }
  }

  return (
    <Dialog header="Clasificación del cliente" visible onHide={alCerrar} draggable={false} className="ventana">
      <form className="ventana__campos" onSubmit={(event) => void guardar(event)}>
        <fieldset className="tipos">
          <legend>¿Qué tipo de cliente es?</legend>
          {OPCIONES.map((opcion) => (
            <label key={opcion.tipo} className="tipos__opcion">
              <input type="radio" name="tipo" value={opcion.tipo} checked={tipo === opcion.tipo} onChange={() => { setTipo(opcion.tipo); setError(null); }} />
              <span><strong>{opcion.nombre}</strong><small>{opcion.ayuda}</small></span>
            </label>
          ))}
        </fieldset>
        {tipo === 'TERCERO' && (
          <div className="campo">
            <label htmlFor="k-principal">Su cliente principal</label>
            <AutoComplete inputId="k-principal" value={(principal ?? "") as ClienteBreve | string} suggestions={opciones} field="nombre" dropdown delay={300} minLength={2} placeholder="Buscar por nombre, RUC o DNI"
              showEmptyMessage emptyMessage="Ningún cliente principal coincide" appendTo="self" dropdownIcon="pi pi-chevron-down" completeMethod={({ query }) => void buscar(query)}
              onChange={({ value }: { value: ClienteBreve | string | null }) => { setPrincipal(typeof value === 'string' ? limpiar('texto', value) : value); setError(null); }}
              itemTemplate={(item: ClienteBreve) => <span className="tipos__principal"><strong>{item.nombre}</strong><small>{item.cartera ?? 'Sin cartera'}</small></span>} />
            <small className="ayuda">Solo aparecen los clasificados como principal. Si todavía no lo sabes, déjalo vacío.</small>
          </div>
        )}
        {error && <Message severity="error" text={error} />}
        <Button type="submit" label={guardando ? 'Guardando…' : 'Guardar clasificación'} loading={guardando} disabled={!OPCIONES.some((opcion) => opcion.tipo === tipo)} />
      </form>
    </Dialog>
  );
}
