import { useState, type FormEvent } from 'react';
import { Button } from 'primereact/button';
import { Dropdown } from 'primereact/dropdown';
import { InputText } from 'primereact/inputtext';
import { Message } from 'primereact/message';

import { mensajeDe } from '../../../compartido/api/api';
import { Campo } from '../../../compartido/formulario/Campo';
import { irAlPrimero } from '../../../compartido/formulario/faltantes';
import { equipoActual } from '../../../compartido/mapas/ubicacion';
import { useAvisos } from '../../../compartido/avisos/AvisosContext';
import { useSesion } from '../../acceso/contexto/SesionContext';
import type { Cliente, Contacto, Punto } from '../../cartera/tipos/cliente';
import { registrar } from '../../sinConexion/servicios/sincronizar';
import { faltaContacto } from '../utilidades/falta-contacto';

const CARGOS = ['Dueño o dueña', 'Administración', 'Compras', 'Almacén', 'Recepción de mercadería', 'Caja o pagos', 'Ventas', 'Otro'];

interface Props { ruta: string; contacto: Contacto | null; cliente: Cliente; puntos: Punto[]; alCancelar: (() => void) | null; alGuardar: () => void }

export function ContactoForm({ ruta, contacto, cliente, puntos, alCancelar, alGuardar }: Props) {
  const { exito } = useAvisos();
  const { usuario } = useSesion();
  const [datos, setDatos] = useState({
    nombre: contacto?.nombre ?? '', cargo: contacto?.cargo ?? '', telefono: contacto?.telefono ?? '',
    whatsapp: contacto?.whatsapp ?? '', correo: contacto?.correo ?? '', puntoId: contacto?.puntoId ?? 0,
  });
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [revisado, setRevisado] = useState(false);
  const faltan = revisado ? faltaContacto(datos) : {};
  const cambiar = (campo: keyof typeof datos) => (event: { target: { value: string } }) => setDatos((antes) => ({ ...antes, [campo]: event.target.value }));
  const delErp = !contacto && Boolean(cliente.contacto1 || cliente.telefono1 || cliente.correo1);
  const cargos = datos.cargo && !CARGOS.includes(datos.cargo) ? [datos.cargo, ...CARGOS] : CARGOS;

  async function guardar(event: FormEvent) {
    event.preventDefault();
    if (Object.keys(faltaContacto(datos)).length > 0) {
      setRevisado(true);
      setError(null);
      irAlPrimero(event.currentTarget as HTMLFormElement);
      return;
    }
    setGuardando(true);
    setError(null);
    try {
      const { enCola } = await registrar(usuario!.cuenta, { tipo: 'CONTACTO', ruta, clienteId: cliente.id, cliente: cliente.nombre, contactoId: contacto?.id ?? null, datos: { ...datos, puntoId: datos.puntoId || null }, equipo: await equipoActual() });
      exito(enCola ? 'Guardado en este equipo. Se subirá al volver la conexión' : 'Contacto guardado');
      alGuardar();
    } catch (reason) {
      setError(mensajeDe(reason));
      setGuardando(false);
    }
  }

  return (
    <form className="contacto-form" noValidate onSubmit={(event) => void guardar(event)}>
      {delErp && (
        <Button type="button" size="small" severity="secondary" icon="pi pi-copy" label="Usar los datos del ERP" className="contacto-form__erp"
          onClick={() => setDatos((antes) => ({ ...antes, nombre: cliente.contacto1 ?? '', telefono: cliente.telefono1 ?? '', correo: cliente.correo1 ?? '' }))} />
      )}
      <Campo id="c-nombre" nombre="Nombre completo" falta={faltan.nombre}><InputText id="c-nombre" value={datos.nombre} onChange={cambiar('nombre')} maxLength={150} required autoComplete="off" /></Campo>
      <Campo id="c-cargo" nombre="Cargo o función" falta={faltan.cargo}>
        <Dropdown inputId="c-cargo" value={datos.cargo || null} options={cargos} placeholder="Seleccionar" showClear={datos.cargo !== ''} onChange={({ value }) => setDatos((antes) => ({ ...antes, cargo: (value as string | undefined) ?? '' }))} /></Campo>
      <Campo id="c-telefono" nombre="Teléfono" falta={faltan.telefono}><InputText id="c-telefono" type="tel" inputMode="tel" value={datos.telefono} onChange={cambiar('telefono')} maxLength={20} autoComplete="off" /></Campo>
      <Campo id="c-whatsapp" nombre="WhatsApp" falta={faltan.whatsapp}>
        <InputText id="c-whatsapp" type="tel" inputMode="tel" value={datos.whatsapp} onChange={cambiar('whatsapp')} maxLength={20} autoComplete="off" />
        {datos.telefono && !datos.whatsapp && <Button type="button" text size="small" label="Es el mismo del teléfono" onClick={() => setDatos((antes) => ({ ...antes, whatsapp: antes.telefono }))} />}
      </Campo>
      <Campo id="c-correo" nombre="Correo" falta={faltan.correo}><InputText id="c-correo" type="email" inputMode="email" value={datos.correo} onChange={cambiar('correo')} maxLength={150} autoComplete="off" /></Campo>
      {puntos.length > 1 && (
        <div className="campo"><label htmlFor="c-punto">¿Dónde atiende?</label>
          <Dropdown inputId="c-punto" value={datos.puntoId} onChange={({ value }) => setDatos((antes) => ({ ...antes, puntoId: value as number }))}
            options={[{ label: 'En todos los puntos', value: 0 }, ...puntos.map(({ id, nombre }) => ({ label: nombre, value: id }))]} /></div>
      )}
      <footer className="panel__pie">
        {(error ?? Object.keys(faltan).length > 0) && <Message severity="error" text={error ?? 'Completa los datos marcados en rojo.'} />}
        <p>{alCancelar && <Button type="button" text label="Cancelar" onClick={alCancelar} />}</p>
        <Button type="submit" label={guardando ? 'Guardando…' : 'Guardar contacto'} loading={guardando} />
      </footer>
    </form>
  );
}
