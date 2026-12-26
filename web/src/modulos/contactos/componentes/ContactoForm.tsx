import { useEffect, useState, type FormEvent } from 'react';
import { Button } from 'primereact/button';
import { InputText } from 'primereact/inputtext';
import { Message } from 'primereact/message';

import { escribir, limpiar } from '../../../compartido/formulario/escribir';
import { fijarBorrador, leerBorrador } from '../../../compartido/formulario/borrador';
import { Campo } from '../../../compartido/formulario/Campo';
import { CampoLista } from '../../../compartido/formulario/CampoLista';
import { irAlPrimero } from '../../../compartido/formulario/faltantes';
import { equipoActual } from '../../../compartido/mapas/ubicacion';
import { useAvisos } from '../../../compartido/avisos/AvisosContext';
import { useSesion } from '../../acceso/contexto/SesionContext';
import type { Cliente, Contacto, Punto } from '../../cartera/tipos/cliente';
import { registrar } from '../../sinConexion/servicios/sincronizar';
import { contactoRepetido } from '../utilidades/contacto-repetido';
import { faltaContacto } from '../utilidades/falta-contacto';

const CARGOS = ['Dueño o dueña', 'Administración', 'Compras', 'Almacén', 'Recepción de mercadería', 'Caja o pagos', 'Ventas', 'Otro'];
const TIPO = { nombre: 'letras', telefono: 'numeros', whatsapp: 'numeros', correo: 'correo' } as const;

interface Props { ruta: string; contacto: Contacto | null;
  /** Los que ya tiene el cliente, para avisar si se repite. */
  contactos: Contacto[]; cliente: Cliente; puntos: Punto[];
  /** Únicos puntos que se pueden elegir; null = cualquiera, o todos a la vez. */
  destinos: Punto[] | null; alCancelar: (() => void) | null; alGuardar: () => void }

export function ContactoForm({ ruta, contacto, contactos, cliente, puntos, destinos, alCancelar, alGuardar }: Props) {
  const { exito, preguntar, error: mostrarError } = useAvisos();
  const { usuario } = useSesion();
  const clave = `${usuario?.cuenta}.contacto.${cliente.id}.${contacto?.id ?? 'nuevo'}`;
  const [inicial] = useState({
    nombre: limpiar('letras', contacto?.nombre ?? ''), cargo: contacto?.cargo ?? '', telefono: limpiar('numeros', contacto?.telefono ?? ''),
    whatsapp: limpiar('numeros', contacto?.whatsapp ?? ''), correo: contacto?.correo ?? '', puntoId: contacto?.puntoId ?? destinos?.[0]?.id ?? 0,
  });
  // Lo escrito sigue ahí si la página se recarga
  const [datos, setDatos] = useState(() => leerBorrador<typeof inicial>(clave) ?? inicial);
  useEffect(() => { fijarBorrador(clave, JSON.stringify(datos) === JSON.stringify(inicial) ? null : datos); }, [clave, datos, inicial]);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [revisado, setRevisado] = useState(false);
  const faltan = revisado ? faltaContacto(datos) : {};
  const campo = (cual: 'nombre' | 'telefono' | 'whatsapp' | 'correo') => ({ value: datos[cual], ...escribir(TIPO[cual], (texto) => setDatos((antes) => ({ ...antes, [cual]: texto }))) });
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
    const repetido = contactoRepetido(datos, contactos, contacto?.id ?? null);
    if (repetido?.igual) {
      const ver = await preguntar({ titulo: 'Ya tienes este contacto', texto: `${repetido.contacto.nombre} ya está registrado en este cliente con los mismos datos. No se guardó otra vez.`, accion: 'Ver el registrado' });
      if (ver && alCancelar) { fijarBorrador(clave, null); alCancelar(); }
      return;
    }
    if (repetido && !await preguntar({ titulo: 'Ya tienes un contacto parecido', texto: `${repetido.contacto.nombre} ya está registrado en este cliente. Coincide: ${repetido.coincide.join(', ')}.`, accion: 'Guardar de todos modos' })) return;
    setGuardando(true);
    setError(null);
    try {
      const { enCola } = await registrar(usuario!.cuenta, { tipo: 'CONTACTO', ruta, clienteId: cliente.id, cliente: cliente.nombre, contactoId: contacto?.id ?? null, datos: { ...datos, puntoId: datos.puntoId || null }, equipo: await equipoActual() });
      exito(enCola ? 'Guardado en este equipo. Se subirá al volver la conexión' : 'Contacto guardado');
      fijarBorrador(clave, null);
      alGuardar();
    } catch (reason) {
      mostrarError(reason);
      setGuardando(false);
    }
  }

  return (
    <form className="contacto-form" noValidate onSubmit={(event) => void guardar(event)}>
      {delErp && (
        <Button type="button" size="small" severity="secondary" icon="pi pi-copy" label="Usar los datos de origen" className="contacto-form__erp"
          onClick={() => setDatos((antes) => ({ ...antes, nombre: limpiar('letras', cliente.contacto1 ?? ''), telefono: limpiar('numeros', cliente.telefono1 ?? '').slice(0, 15), correo: limpiar('correo', cliente.correo1 ?? '') }))} />
      )}
      <Campo id="c-nombre" nombre="Nombre completo" falta={faltan.nombre}><InputText id="c-nombre" {...campo('nombre')} maxLength={150} required autoComplete="off" /></Campo>
      <Campo id="c-cargo" nombre="Cargo o función" falta={faltan.cargo}>
        <CampoLista id="c-cargo" value={datos.cargo || null} opciones={cargos.map((cargo) => ({ value: cargo, label: cargo }))} guia="Elegir" onChange={(cargo) => setDatos((antes) => ({ ...antes, cargo }))} /></Campo>
      <Campo id="c-telefono" nombre="Teléfono" falta={faltan.telefono}><InputText id="c-telefono" type="tel" inputMode="numeric" {...campo('telefono')} maxLength={15} autoComplete="off" /></Campo>
      <Campo id="c-whatsapp" nombre="WhatsApp" falta={faltan.whatsapp}>
        <InputText id="c-whatsapp" type="tel" inputMode="numeric" {...campo('whatsapp')} maxLength={15} autoComplete="off" />
        {datos.telefono && !datos.whatsapp && <Button type="button" text size="small" label="Es el mismo del teléfono" onClick={() => setDatos((antes) => ({ ...antes, whatsapp: antes.telefono }))} />}
      </Campo>
      <Campo id="c-correo" nombre="Correo" falta={faltan.correo}><InputText id="c-correo" type="email" inputMode="email" {...campo('correo')} maxLength={150} autoComplete="off" /></Campo>
      {puntos.length > 1 && (
        <div className="campo"><label htmlFor="c-punto">¿Dónde atiende?</label>
          <CampoLista id="c-punto" value={String(datos.puntoId)} onChange={(value) => setDatos((antes) => ({ ...antes, puntoId: Number(value) }))}
            opciones={[...(destinos ? [] : [{ label: 'En todos los puntos', value: '0' }]), ...(destinos ?? puntos).map(({ id, nombre }) => ({ label: nombre, value: String(id) }))]} /></div>
      )}
      <footer className="panel__pie">
        {(error ?? Object.keys(faltan).length > 0) && <Message severity="error" text={error ?? 'Completa los datos marcados en rojo.'} />}
        <p>{alCancelar && <Button type="button" text label="Cancelar" onClick={() => { fijarBorrador(clave, null); alCancelar(); }} />}</p>
        <Button type="submit" label={guardando ? 'Guardando…' : 'Guardar contacto'} loading={guardando} />
      </footer>
    </form>
  );
}
