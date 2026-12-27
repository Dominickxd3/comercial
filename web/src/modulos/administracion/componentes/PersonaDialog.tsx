import { useState, type FormEvent } from 'react';
import { Button } from 'primereact/button';
import { Dialog } from 'primereact/dialog';
import { InputSwitch } from 'primereact/inputswitch';
import { InputText } from 'primereact/inputtext';
import { Message } from 'primereact/message';
import { SelectButton } from 'primereact/selectbutton';

import { nombreCorto } from '../../../compartido/formato/nombre';
import { escribir } from '../../../compartido/formulario/escribir';
import { api } from '../../../compartido/api/api';
import { useAvisos } from '../../../compartido/avisos/AvisosContext';
import { CampoLista } from '../../../compartido/formulario/CampoLista';
import { cuenta as contar } from '../../../compartido/formato/fechas';
import type { Rol } from '../../acceso/contexto/SesionContext';
import { type Cartera, type Directorio, type Persona, ROL } from '../servicios/tipos';

export type Vista = 'informacion' | 'rol' | 'carteras';
const TITULO: Record<Vista, string> = { informacion: 'Editar información', rol: 'Roles y permisos', carteras: 'Gestionar carteras' };
interface Props { persona: Persona | null;
  /** Qué parte se edita; al dar acceso se ve todo. */
  vista?: Vista;
  /** Cuenta del ERP, o correo de Google, ya elegida al dar acceso. */
  cuentaInicial?: string; nombreInicial?: string;
  carteras: Cartera[]; directorio: Directorio; alCerrar: () => void; alGuardar: () => void }

const PERMISOS: Record<Rol, string> = {
  VENDEDOR: 'Registra y corrige los clientes de sus carteras.', SUPERVISOR: 'Ve los clientes de su equipo, aprueba, observa y consulta reportes.',
  DISTRIBUCION: 'Consulta todos los clientes y revisa ubicaciones. No edita datos.', ADMIN: 'Ve todo, administra accesos y consulta la auditoría.',
};

export function PersonaDialog({ persona, vista, cuentaInicial = '', nombreInicial = '', carteras, directorio, alCerrar, alGuardar }: Props) {
  const { exito, error: mostrarError } = useAvisos();
  const [cuenta, setCuenta] = useState(cuentaInicial);
  const [nombre, setNombre] = useState(nombreInicial);
  const [rol, setRol] = useState<Rol>(persona?.rol ?? 'VENDEDOR');
  const [elegidas, setElegidas] = useState<string[]>(persona?.carteras ?? []);
  const [conGoogle, setConGoogle] = useState(cuentaInicial.includes('@'));
  const [trabajadorId, setTrabajadorId] = useState(persona?.trabajadorId ?? directorio.cuentas.find((item) => item.cuenta === cuentaInicial)?.trabajadorId ?? null);
  const [verTodas, setVerTodas] = useState(directorio.cuentas.some((item) => item.cuenta === cuentaInicial && item.trabajadorId === null));
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const vigentes = directorio.cuentas.filter((item) => item.trabajadorId !== null);
  const sinTrabajador = !persona && !conGoogle && cuenta !== '' && trabajadorId === null;
  const conCartera = rol === 'VENDEDOR' || rol === 'SUPERVISOR';
  // Las cuentas de Google no existen en el ERP: son las únicas a las que se les elige la cartera
  const google = persona ? persona.erpActivo === null : conGoogle;
  const delErp = persona ? persona.carteras.length : directorio.cuentas.find((item) => item.cuenta === cuenta)?.carteras;
  const cambiaRol = persona !== null && persona.rol !== 'VENDEDOR' && persona.rol !== 'SUPERVISOR';
  const trabajadores = directorio.trabajadores.map(({ id, nombre: quien, cargo }) => ({ value: String(id), label: `${quien} · ${cargo}` }));
  // El trabajador ya cesado no está en la lista, pero se tiene que ver
  if (persona?.trabajadorId && persona.trabajadorVigente === false) trabajadores.unshift({ value: String(persona.trabajadorId), label: `${persona.trabajador} · cesado` });

  const ve = (parte: Vista): boolean => !persona || !vista || vista === parte;
  // Las carteras de una cuenta del ERP se marcan allá: aquí solo se ven
  const soloVer = persona !== null && vista === 'carteras' && !(google && conCartera);

  async function guardar(event: FormEvent) {
    event.preventDefault();
    if (!persona && !cuenta) { setError('Elige el usuario del ERP.'); return; }
    setGuardando(true);
    setError(null);
    const comun = { rol, trabajadorId, carteras: conCartera && google ? elegidas : [] };
    try {
      if (persona) await api(`/administracion/usuarios/${persona.id}`, { metodo: 'PUT', cuerpo: { ...comun, activo: persona.activo } });
      else await api('/administracion/usuarios', { metodo: 'POST', cuerpo: { ...comun, cuenta, nombre: conGoogle ? nombre : null, sinTrabajador } });
      exito(persona ? 'Cambios guardados' : 'Acceso creado');
      alGuardar();
    } catch (reason) {
      mostrarError(reason);
      setGuardando(false);
    }
  }

  return (
    <Dialog header={persona ? `${vista ? TITULO[vista] : 'Editar'}: ${nombreCorto(persona.nombre)}` : 'Dar acceso'} visible onHide={alCerrar} draggable={false} className="ventana">
      <form className="ventana__campos" onSubmit={(event) => void guardar(event)}>
        {!persona && (
          <>
            <SelectButton value={conGoogle} allowEmpty={false} aria-label="Cómo entra" onChange={({ value }) => { setConGoogle(value as boolean); setCuenta(''); setElegidas([]); setTrabajadorId(null); }}
              options={[{ label: 'Usuario del ERP', value: false }, { label: 'Google', value: true }]} />
            {conGoogle ? (
              <>
                <div className="campo"><label htmlFor="a-correo">Correo de Google</label>
                  <InputText id="a-correo" type="email" value={cuenta} {...escribir('correo', setCuenta)} maxLength={150} required autoCapitalize="none" autoComplete="off" /></div>
                <div className="campo"><label htmlFor="a-nombre">Nombre completo</label>
                  <InputText id="a-nombre" value={nombre} {...escribir('letras', setNombre)} maxLength={150} required autoComplete="off" /></div>
              </>
            ) : (
              <div className="campo"><label htmlFor="a-cuenta">Usuario del ERP</label>
                <CampoLista id="a-cuenta" value={cuenta || null} guia="Escribe el nombre o usuario"
                  onChange={(value) => { setCuenta(value); setTrabajadorId(directorio.cuentas.find((item) => item.cuenta === value)?.trabajadorId ?? null); }}
                  opciones={(verTodas ? directorio.cuentas : vigentes).map((item) => ({ value: item.cuenta, label: `${item.nombre} (${item.cuenta})${item.trabajadorId === null ? ' · sin trabajador vigente' : ''}` }))} />
                {directorio.cuentas.length > vigentes.length && (
                  <div className="ventana__casilla"><InputSwitch inputId="a-todas" checked={verTodas} onChange={({ value }) => { setVerTodas(value === true); setCuenta(''); setTrabajadorId(null); }} />
                    <label htmlFor="a-todas">Ver también {contar(directorio.cuentas.length - vigentes.length, 'cuenta', 'cuentas')} sin trabajador vigente</label></div>
                )}</div>
            )}
          </>
        )}
        {ve('rol') && <div className="campo"><label htmlFor="a-rol">Rol</label>
          <CampoLista id="a-rol" value={rol} onChange={(value) => setRol(value as Rol)} opciones={Object.entries(ROL).map(([value, label]) => ({ value, label }))} />
          <small className="ayuda">{PERMISOS[rol]}</small></div>}
        {ve('informacion') && <div className="campo"><label htmlFor="a-trabajador">Trabajador <small>(opcional)</small></label>
          <CampoLista id="a-trabajador" vaciable value={trabajadorId === null ? null : String(trabajadorId)} guia="Escribe el nombre del trabajador"
            opciones={trabajadores} onChange={(value) => setTrabajadorId(value ? Number(value) : null)} />
          <small className="ayuda">Si la persona deja la empresa en el ERP, su acceso se corta solo.</small></div>}
        {sinTrabajador && <Message severity="warn" text="Esta cuenta no corresponde a ningún trabajador vigente: puede ser de alguien que ya salió. Elige el trabajador o continúa solo si es una cuenta compartida." />}
        {(ve('carteras') || ve('rol')) && conCartera && !google && delErp !== undefined && (
          <p className="ventana__erp"><i className="pi pi-sync" aria-hidden="true" /> {cambiaRol ? 'Verá las carteras que tenga marcadas en el ERP.'
            : delErp > 0 ? `Verá ${contar(delErp, 'cartera que tiene marcada', 'carteras que tiene marcadas')} en el ERP. Si allá cambian, aquí se actualiza solo.`
              : 'No tiene carteras con clientes marcadas en el ERP (Pedidos - GP), así que no verá ninguno. Cuando se las marquen allá, aparecerán solas.'}</p>
        )}
        {ve('carteras') && persona && !google && (persona.carteras.length > 0 && conCartera
          ? <ul className="ventana__lista">{persona.carteras.map((codigo) => <li key={codigo}>{carteras.find((cartera) => cartera.codigo === codigo)?.nombre ?? codigo}</li>)}</ul>
          : !conCartera && <p className="ventana__erp">Por su rol ve todas las carteras.</p>)}
        {(ve('carteras') || ve('rol')) && conCartera && google && (
          <div className="campo"><label htmlFor="a-carteras">Carteras</label>
            <CampoLista id="a-carteras" value={null} guia="Escribe la cartera para agregarla" onChange={(codigo) => setElegidas((antes) => [...antes, codigo])}
              opciones={carteras.filter(({ codigo }) => !elegidas.includes(codigo)).map((cartera) => ({ value: cartera.codigo, label: `${cartera.nombre} (${contar(cartera.clientes, 'cliente', 'clientes')})` }))} />
            {elegidas.length > 0 && <ul className="elegidas">{elegidas.map((codigo) => {
              const nombreCartera = carteras.find((cartera) => cartera.codigo === codigo)?.nombre ?? codigo;
              return <li key={codigo}>{nombreCartera}<button type="button" aria-label={`Quitar ${nombreCartera}`} onClick={() => setElegidas((antes) => antes.filter((uno) => uno !== codigo))}><i className="pi pi-times" aria-hidden="true" /></button></li>;
            })}</ul>}
            <small className="ayuda">La cuenta de Google no existe en el ERP, por eso se eligen aquí.</small></div>
        )}
        {error && <Message severity="error" text={error} />}
        {soloVer ? <Button type="button" label="Entendido" onClick={alCerrar} /> : <Button type="submit" label={guardando ? 'Guardando…' : persona ? 'Guardar cambios' : 'Dar acceso'} loading={guardando} />}
      </form>
    </Dialog>
  );
}
