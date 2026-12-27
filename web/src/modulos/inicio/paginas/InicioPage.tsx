import { useEffect } from 'react';
import { Link } from 'react-router-dom';

import { REFRESCAR } from '../../../compartido/api/api';
import { useDatos } from '../../../compartido/api/useDatos';
import { Cargando, ErrorCarga, Vacio } from '../../../compartido/plantilla/Estados';
import { useSesion } from '../../acceso/contexto/SesionContext';
import { primerNombre } from '../../acceso/utilidades/nombre';
import { ROL } from '../../administracion/servicios/tipos';
import type { ClienteLista, Filtro, Resumen } from '../../cartera/tipos/cliente';
import { atajos, tituloRango } from '../../reportes/utilidades/periodos';
import { ActividadReciente } from '../componentes/ActividadReciente';
import { Avance } from '../componentes/Avance';
import { Composicion } from '../componentes/Composicion';
import { type Dato, Indicador } from '../componentes/Indicador';
import { MejoresVendedores } from '../componentes/MejoresVendedores';
import { MiActividad } from '../componentes/MiActividad';
import { type Pendiente, PorAtender } from '../componentes/PorAtender';
import { prioridadDe, saludo } from '../utilidades/resumen';
import './inicio.scss';

/** Cada cuánto trae el portal los clientes: un tipo cambiado allá se ve aquí sin recargar la página. */
const CADA_MS = 5 * 60_000;
const COMPOSICION = { ADMIN: 'Composición de la cartera', DISTRIBUCION: 'Composición de la cartera', SUPERVISOR: 'Composición de tus carteras', VENDEDOR: 'Composición de mi cartera' };
const HISTORIAL = { ADMIN: { a: '/auditoria', texto: 'Ver historial' }, SUPERVISOR: { a: '/reportes', texto: 'Ver reportes' }, DISTRIBUCION: undefined, VENDEDOR: undefined };

/** El mismo resumen para todos, con los datos de cada rol: administrador y supervisor ven cómo va el equipo; vendedor y distribución, lo suyo y lo que les falta atender. */
export function InicioPage() {
  const sesion = useSesion();
  const usuario = sesion.usuario!;
  const veRevision = sesion.puede('REVISION');
  const vendedor = usuario.rol === 'VENDEDOR';
  const equipo = usuario.rol === 'SUPERVISOR' || usuario.rol === 'ADMIN';
  const { datos, error, recargar } = useDatos<Resumen>('/resumen');
  const revision = useDatos<{ conteos: Record<'PENDIENTE' | 'CORREGIDO', number> }>(vendedor || equipo || !veRevision ? null : '/revision?situacion=PENDIENTE&pagina=1').datos?.conteos;
  const siguiente = useDatos<{ clientes: ClienteLista[] }>(vendedor ? '/clientes?filtro=pendientes&pagina=1' : null).datos?.clientes[0];
  useEffect(() => {
    const reloj = window.setInterval(() => window.dispatchEvent(new CustomEvent(REFRESCAR, { detail: 'todo' })), CADA_MS);
    return () => window.clearInterval(reloj);
  }, []);
  if (!datos) return error ? <ErrorCarga texto={error} reintentar={recargar} /> : <Cargando />;

  const { conteos } = datos;
  const nombre = primerNombre(usuario.nombre);
  if (conteos.todos === 0) return <div className="modulo"><Vacio icono="pi-users" titulo="Todavía no tienes clientes asignados"><p>Pide a un administrador que te asigne tu cartera.</p></Vacio></div>;
  // Mientras no se sabe qué hay por revisar no se afirma que no hay nada
  const primero = !equipo && (vendedor || revision || !veRevision) ? prioridadDe(vendedor, conteos, revision, siguiente?.id) : null;
  const clientes = (filtro: Filtro) => ({ valor: conteos[filtro], a: '/clientes', filtros: { filtro } });
  const observados = clientes('observados');
  const indicadores: Dato[] = [
    { texto: vendedor ? 'Mis clientes' : 'Clientes', icono: 'pi-users', ...clientes('todos') },
    { texto: 'Completos', icono: 'pi-check-circle', tono: 'listo', ...clientes('completos') },
    vendedor || equipo || !veRevision ? { texto: 'Pendientes', icono: 'pi-clock', ...clientes('pendientes') }
      : { texto: 'Por revisar', icono: 'pi-inbox', valor: revision?.PENDIENTE, a: '/revision', filtros: { situacion: 'PENDIENTE' } },
    { texto: 'Por corregir', icono: 'pi-exclamation-circle', tono: conteos.observados ? 'error' : undefined, ...observados },
  ];
  const pendientes: Pendiente[] = [
    ...(veRevision ? [{ texto: 'Correcciones por revisar', hacer: 'El vendedor ya hizo el cambio: apruébalo o pide otro.', icono: 'pi-sync', valor: revision?.CORREGIDO, a: '/revision', filtros: { situacion: 'CORREGIDO' } },
    { texto: 'Direcciones por revisar', hacer: 'Comprueba la ubicación, las fotos y el contacto.', icono: 'pi-inbox', valor: revision?.PENDIENTE, a: '/revision', filtros: { situacion: 'PENDIENTE' } }] : []),
    { texto: vendedor ? 'Clientes por corregir' : 'Clientes observados', hacer: vendedor ? 'Cambia lo que te pidieron y vuelve a enviarlo.' : 'Esperan que el vendedor los corrija.', icono: 'pi-exclamation-circle', ...observados },
    { texto: 'Empezados sin terminar', hacer: 'Completa el dato que les falta.', icono: 'pi-clock', ...clientes('incompletos') },
    { texto: 'Clientes nuevos', hacer: 'Recién asignados: registra sus datos.', icono: 'pi-user-plus', ...clientes('nuevos') },
    { texto: 'Terceros sin principal', hacer: 'Elige a qué cliente principal pertenecen.', icono: 'pi-sitemap', ...clientes('sin_principal') },
    { texto: 'Posibles duplicados', hacer: 'Tienen el mismo documento que otro cliente.', icono: 'pi-clone', ...clientes('duplicados') },
  ];

  return (
    <div className="modulo inicio">
      <header className="inicio__saludo">
        <div><h1>{saludo()}, {nombre}</h1><p><b>{ROL[usuario.rol]}</b> {tituloRango(atajos()[0]!.rango)}</p></div>
        {primero && <Link to={primero.a} state={primero.filtros && { filtros: primero.filtros }} title={primero.detalle} className="p-button p-component">{primero.titulo}</Link>}
      </header>
      <div className="kpis">{indicadores.map((uno) => <Indicador key={uno.texto} {...uno} />)}</div>
      <div className="inicio__equipo">
        {equipo ? <MejoresVendedores admin={usuario.rol === 'ADMIN'} /> : <Avance conteos={conteos} titulo={vendedor ? 'Mi avance del registro' : 'Avance del registro'} />}
        <Composicion titulo={COMPOSICION[usuario.rol]} general={datos} />
      </div>
      {equipo ? <ActividadReciente historial={usuario.rol === 'ADMIN' || sesion.puede('REPORTES') ? HISTORIAL[usuario.rol] : undefined} /> : <div className="inicio__equipo"><PorAtender filas={pendientes} /><MiActividad /></div>}
    </div>
  );
}
