import { useCallback, useState, type FormEvent } from 'react';
import { Button } from 'primereact/button';
import { InputText } from 'primereact/inputtext';
import { Message } from 'primereact/message';

import { escribir } from '../../../compartido/formulario/escribir';
import { ErrorApi, mensajeDe } from '../../../compartido/api/api';
import { useAvisos } from '../../../compartido/avisos/AvisosContext';
import { fechaHora } from '../../../compartido/formato/fechas';
import { obtenerPunto, type SinPunto } from '../../../compartido/mapas/ubicacion';
import { AyudaUbicacion } from '../componentes/AyudaUbicacion';
import { GoogleButton } from '../componentes/GoogleButton';
import { type Credencial, useSesion } from '../contexto/SesionContext';
import './ingreso.scss';

export function IngresoPage() {
  const { aviso, googleClientId, entrar } = useSesion();
  const { preguntar } = useAvisos();
  const [usuario, setUsuario] = useState('');
  const [clave, setClave] = useState('');
  const [verClave, setVerClave] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sinLugar, setSinLugar] = useState<SinPunto['motivo'] | null>(null);

  const ingresar = useCallback(async (credencial: Credencial) => {
    setEnviando(true);
    setError(null);
    setSinLugar(null);
    const equipo = await obtenerPunto({ preguntar: true, esperaMs: 10_000 });
    if ('motivo' in equipo) { setSinLugar(equipo.motivo); setEnviando(false); return; }
    try {
      try {
        await entrar(credencial, equipo, false);
      } catch (reason) {
        if (!(reason instanceof ErrorApi) || reason.estado !== 409) throw reason;
        const { ultimaActividad } = reason.datos.previa as { ultimaActividad: string };
        const seguir = await preguntar({
          titulo: 'Ya tienes una sesión abierta',
          texto: `Se usó por última vez ${fechaHora(ultimaActividad)}. Si continúas aquí, se cerrará en el otro equipo.`,
          accion: 'Continuar aquí',
        });
        if (seguir) await entrar(credencial, equipo, true);
      }
    } catch (reason) {
      setError(mensajeDe(reason));
    }
    setEnviando(false);
  }, [entrar, preguntar]);
  const conGoogle = useCallback((idToken: string) => { void ingresar({ idToken }); }, [ingresar]);

  function enviar(event: FormEvent) {
    event.preventDefault();
    if (!enviando) void ingresar({ usuario, clave });
  }

  return (
    <main className="ingreso">
      <section className="ingreso__panel">
        <div className="ingreso__marca"><img src="/logo_gp_240.png" alt="" width={44} height={44} /><span>GP <strong>Comercial</strong></span></div>
        <h1>Ingresa a tu cartera</h1>
        <p className="ingreso__intro">Usa el mismo usuario y contraseña del ERP.</p>
        {sinLugar && <AyudaUbicacion motivo={sinLugar} />}
        {!sinLugar && (error ?? aviso) && <Message severity={error ? 'error' : 'warn'} text={error ?? aviso} />}
        <form onSubmit={enviar}>
          <label htmlFor="usuario">Usuario</label>
          <InputText id="usuario" name="username" value={usuario} {...escribir('usuario', setUsuario)} autoComplete="username"
            autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="next" maxLength={50} required />
          <label htmlFor="clave">Contraseña</label>
          <div className="ingreso__clave">
            <InputText id="clave" name="password" type={verClave ? 'text' : 'password'} value={clave} onChange={(event) => setClave(event.target.value)}
              autoComplete="current-password" enterKeyHint="done" maxLength={50} required />
            <Button type="button" text icon={`pi ${verClave ? 'pi-eye-slash' : 'pi-eye'}`} aria-label={verClave ? 'Ocultar contraseña' : 'Ver contraseña'}
              onClick={() => setVerClave((valor) => !valor)} />
          </div>
          <Button type="submit" label={enviando ? 'Ingresando…' : sinLugar ? 'Intentar de nuevo' : 'Ingresar'} loading={enviando} />
        </form>
        {googleClientId && <><p className="ingreso__o"><span>o</span></p><GoogleButton clientId={googleClientId} onToken={conGoogle} /></>}
        <p className="ingreso__nota"><i className="pi pi-map-marker" aria-hidden="true" /> Para ingresar tienes que permitir la ubicación. Se registran la hora y el lugar de cada ingreso y de cada cambio que guardes.</p>
        <p className="ingreso__nota">¿No puedes entrar? Pide a Sistemas que te dé acceso al portal.</p>
      </section>
    </main>
  );
}
