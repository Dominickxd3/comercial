import { type FormEvent, useEffect, useState } from 'react';
import { Button } from 'primereact/button';
import { Dialog } from 'primereact/dialog';
import { InputText } from 'primereact/inputtext';
import { Message } from 'primereact/message';

import { api, mensajeDe } from '../../../compartido/api/api';
import { useAvisos } from '../../../compartido/avisos/AvisosContext';
import { claveDelMapa } from '../../../compartido/mapas/google-loader';
import { probarClave } from '../servicios/probar-clave';

/** Google Maps no admite cambiar de clave en una página abierta: hay que cargarla otra vez. */
const RECARGAR_MS = 1_500;

export function ClaveMapa() {
  const { exito } = useAvisos();
  const [abierta, setAbierta] = useState(false);
  const [actual, setActual] = useState<string | null>(null);
  const [clave, setClave] = useState('');
  const [paso, setPaso] = useState<'probando' | 'guardando' | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { if (abierta) void claveDelMapa().then((una) => setActual(una ? `termina en ${una.slice(-4)}` : 'ninguna')); }, [abierta]);

  function cerrar() { if (!paso) { setAbierta(false); setClave(''); setError(null); } }

  async function guardar(event: FormEvent) {
    event.preventDefault();
    const nueva = clave.trim();
    if (!/^[A-Za-z0-9_.-]{30,120}$/.test(nueva)) { setError('Esa no parece una clave de Google Maps. Cópiala completa, sin espacios.'); return; }
    if (nueva === await claveDelMapa()) { setError('Es la misma clave que ya está en uso.'); return; }
    setError(null);
    try {
      setPaso('probando');
      await probarClave(nueva);
      setPaso('guardando');
      await api('/administracion/consumo-mapas/clave', { metodo: 'PUT', cuerpo: { clave: nueva } });
      exito('Clave del mapa cambiada');
      window.setTimeout(() => window.location.reload(), RECARGAR_MS);
    } catch (reason) {
      setError(mensajeDe(reason));
      setPaso(null);
    }
  }

  return (
    <>
      <Button type="button" outlined icon="pi pi-key" label="Cambiar clave" onClick={() => setAbierta(true)} />
      <Dialog header="Clave de Google Maps" visible={abierta} onHide={cerrar} closable={!paso} draggable={false} className="ventana">
        <form className="ventana__campos" onSubmit={(event) => void guardar(event)}>
          <p className="modulo__nota">Clave en uso: <b>{actual ?? '…'}</b></p>
          <div className="campo"><label htmlFor="clave-mapa">Clave nueva</label>
            <InputText id="clave-mapa" type="password" value={clave} onChange={({ target }) => setClave(target.value)} maxLength={130} required disabled={paso !== null} autoComplete="new-password" autoCapitalize="none" spellCheck={false} /></div>
          <p className="modulo__nota">Se prueba con Google antes de guardarla. Si no funciona, sigue la actual.</p>
          {error && <Message severity="error" text={error} role="alert" />}
          <Button type="submit" label={paso === 'probando' ? 'Probando con Google…' : paso === 'guardando' ? 'Guardando…' : 'Probar y guardar'} loading={paso !== null} />
        </form>
      </Dialog>
    </>
  );
}
