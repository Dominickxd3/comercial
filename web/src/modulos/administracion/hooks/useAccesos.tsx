import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from 'primereact/button';
import { Dialog } from 'primereact/dialog';
import { InputText } from 'primereact/inputtext';
import type { MenuItem } from 'primereact/menuitem';

import { nombreCorto } from '../../../compartido/formato/nombre';
import { escribir } from '../../../compartido/formulario/escribir';
import { api } from '../../../compartido/api/api';
import { useDatos } from '../../../compartido/api/useDatos';
import { useAvisos } from '../../../compartido/avisos/AvisosContext';
import { fechaHora } from '../../../compartido/formato/fechas';
import { dispositivo } from '../../auditoria/utilidades/eventos';
import { PersonaDialog, type Vista } from '../componentes/PersonaDialog';
import type { Cartera, Directorio, EstadoCuenta, Persona } from '../servicios/tipos';

type Ventana = { tipo: 'editar'; persona: Persona | null; vista?: Vista; cuenta?: string; nombre?: string } | { tipo: 'sesion' | 'suspender'; persona: Persona } | null;
const SESION = { ACTIVA: 'Activa', CERRADA: 'Cerrada', EXPIRADA: 'Expirada' };

function SuspenderDialog({ persona, alCerrar, aplicar }: { persona: Persona; alCerrar: () => void; aplicar: (motivo: string) => Promise<void> }) {
  const [motivo, setMotivo] = useState('');
  const [enviando, setEnviando] = useState(false);
  return (
    <Dialog visible header={`Suspender a ${nombreCorto(persona.nombre)} (${persona.cuenta})`} onHide={alCerrar} draggable={false} className="ventana">
      <form className="ventana__campos" onSubmit={(event) => { event.preventDefault(); setEnviando(true); void aplicar(motivo.trim()).finally(() => setEnviando(false)); }}>
        <p className="ventana__erp">Se cerrará su sesión y no podrá ingresar hasta que lo habilites. Su historial se conserva.</p>
        <div className="campo"><label htmlFor="s-motivo">Motivo <small>(opcional)</small></label><InputText id="s-motivo" value={motivo} maxLength={200} {...escribir('texto', setMotivo)} /></div>
        <Button type="submit" severity="danger" label="Suspender acceso" loading={enviando} />
      </form>
    </Dialog>
  );
}

/** Todo lo que se puede hacer con el acceso de una persona: opciones del menú y sus ventanas. */
export function useAccesos(alCambiar?: () => void) {
  const navegar = useNavigate();
  const { exito, error, preguntar } = useAvisos();
  const personas = useDatos<{ usuarios: Persona[] }>('/administracion/usuarios');
  const carteras = useDatos<{ carteras: Cartera[] }>('/administracion/carteras');
  const directorio = useDatos<Directorio>('/administracion/directorio');
  const [ventana, setVentana] = useState<Ventana>(null);
  const partes = [personas, carteras, directorio];
  const recargar = () => { partes.forEach((parte) => parte.recargar()); alCambiar?.(); };
  const cerrar = () => setVentana(null);

  const hacer = async (ruta: string, cuerpo: object | undefined, texto: string) => {
    try { await api(ruta, { metodo: 'POST', cuerpo }); exito(texto); cerrar(); recargar(); } catch (reason) { error(reason); }
  };
  const fijar = (persona: Persona, estado: EstadoCuenta, motivo: string | null, texto: string) => hacer(`/administracion/usuarios/${persona.id}/estado`, { estado, motivo: motivo || null }, texto);
  const cerrarSesion = async (persona: Persona) => {
    if (await preguntar({ titulo: 'Forzar cierre de sesión', texto: `${nombreCorto(persona.nombre)} (${persona.cuenta}) tendrá que ingresar otra vez.`, accion: 'Cerrar su sesión', peligro: true })) {
      await hacer(`/administracion/usuarios/${persona.id}/cerrar-sesion`, undefined, 'Sesión cerrada');
    }
  };
  const habilitar = (persona: Persona) => fijar(persona, 'HABILITADO', null, 'Acceso habilitado');
  const desactivar = async (persona: Persona) => {
    if (await preguntar({ titulo: 'Desactivar cuenta', texto: `Úsalo cuando ${nombreCorto(persona.nombre)} (${persona.cuenta}) ya no trabaje aquí. Su historial se conserva.`, accion: 'Desactivar', peligro: true })) await fijar(persona, 'DESACTIVADO', null, 'Cuenta desactivada');
  };
  const verHistorial = (persona: Persona) => navegar('/auditoria', { state: { filtros: { usuario: String(persona.id) } } });
  const editar = (persona: Persona, vista: Vista) => setVentana({ tipo: 'editar', persona, vista });

  const opciones = (persona: Persona): MenuItem[] => [
    { label: 'Editar información', icon: 'pi pi-pencil', command: () => editar(persona, 'informacion') },
    { label: 'Roles y permisos', icon: 'pi pi-shield', command: () => editar(persona, 'rol') },
    { label: 'Gestionar carteras', icon: 'pi pi-briefcase', command: () => editar(persona, 'carteras') },
    { separator: true },
    { label: 'Sesión activa', icon: 'pi pi-desktop', command: () => setVentana({ tipo: 'sesion', persona }) },
    { label: 'Historial de actividad', icon: 'pi pi-history', command: () => verHistorial(persona) },
    { label: 'Forzar cierre de sesión', icon: 'pi pi-sign-out', disabled: persona.sesion !== 'ACTIVA', command: () => void cerrarSesion(persona) },
    { separator: true },
    ...(persona.estado === 'HABILITADO'
      ? [{ label: 'Suspender acceso', icon: 'pi pi-ban', className: 'menu-peligro', command: () => setVentana({ tipo: 'suspender', persona }) }, { label: 'Desactivar cuenta', icon: 'pi pi-user-minus', className: 'menu-peligro', command: () => void desactivar(persona) }]
      : [{ label: 'Habilitar acceso', icon: 'pi pi-check-circle', command: () => void habilitar(persona) }]),
  ];

  const datosSesion = (persona: Persona): [string, string][] => [
    ['Estado', persona.sesion ? SESION[persona.sesion] : 'Nunca ingresó'], ['Último ingreso', fechaHora(persona.ultimoIngreso)], ['Última actividad', fechaHora(persona.ultimaActividad)],
    ...(persona.cerrada ? [['Terminó', fechaHora(persona.cerrada)] as [string, string]] : []), ['Dispositivo', dispositivo(persona.navegador)], ['IP', persona.ip ?? 'Sin dato'],
  ];
  const ventanas = !ventana ? null : ventana.tipo === 'editar' ? carteras.datos && directorio.datos && (
    <PersonaDialog key={ventana.cuenta ?? ventana.persona?.id ?? 'nueva'} persona={ventana.persona} vista={ventana.vista} cuentaInicial={ventana.cuenta} nombreInicial={ventana.nombre} carteras={carteras.datos.carteras} directorio={directorio.datos}
      alCerrar={cerrar} alGuardar={() => { cerrar(); recargar(); }} />
  ) : ventana.tipo === 'suspender' ? (
    <SuspenderDialog persona={ventana.persona} alCerrar={cerrar} aplicar={(motivo) => fijar(ventana.persona, 'SUSPENDIDO', motivo, 'Acceso suspendido')} />
  ) : (
    <Dialog visible header={`Sesión de ${nombreCorto(ventana.persona.nombre)}`} onHide={cerrar} draggable={false} className="ventana">
      <dl className="fichero">{datosSesion(ventana.persona).map(([nombre, valor]) => <div key={nombre}><dt>{nombre}</dt><dd>{valor}</dd></div>)}</dl>
      {ventana.persona.sesion === 'ACTIVA' && <Button className="ventana__pie" severity="danger" outlined icon="pi pi-sign-out" label="Forzar cierre de sesión" onClick={() => void cerrarSesion(ventana.persona)} />}
    </Dialog>
  );

  return {
    personas: personas.datos?.usuarios ?? null, carteras: carteras.datos?.carteras ?? null, listo: partes.every((parte) => parte.datos), error: partes.find((parte) => parte.error && !parte.datos)?.error ?? null,
    recargar, opciones, ventanas, cerrarSesion, habilitar, verHistorial, darAcceso: (cuenta?: string, nombre?: string) => setVentana({ tipo: 'editar', persona: null, cuenta, nombre }),
  };
}
