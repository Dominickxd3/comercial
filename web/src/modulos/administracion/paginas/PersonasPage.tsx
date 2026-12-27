import { useState } from 'react';
import { Button } from 'primereact/button';

import { useDatos } from '../../../compartido/api/useDatos';
import { nombreCorto } from '../../../compartido/formato/nombre';
import { cuenta, fechaHora } from '../../../compartido/formato/fechas';
import { useFiltros } from '../../../compartido/navegacion/useFiltros';
import { Buscar } from '../../../compartido/plantilla/Buscar';
import { Cargando, ErrorCarga, Vacio } from '../../../compartido/plantilla/Estados';
import { iniciales } from '../../../compartido/plantilla/menu';
import { contiene } from '../../cartera/utilidades/carteras';
import { SolicitudesAcceso } from '../componentes/SolicitudesAcceso';
import { MenuPersona } from '../componentes/MenuPersona';
import { useAccesos } from '../hooks/useAccesos';
import type { Solicitud } from '../servicios/solicitudes';
import { type Persona, ROL } from '../servicios/tipos';
import './administracion.scss';

const ESTADO = { HABILITADO: ['Habilitado', 'listo'], SUSPENDIDO: ['Suspendido', 'error'], DESACTIVADO: ['Desactivado', ''] } as const;
type Filtro = 'HABILITADO' | 'SUSPENDIDO' | 'SESION' | null;

/** El ERP manda: si allá dejó de estar vigente, aquí no puede ingresar aunque la cuenta siga habilitada. */
const bloqueo = ({ trabajadorVigente, erpActivo }: Persona): string | null => (trabajadorVigente === false ? 'Cesado en el ERP' : erpActivo === false ? 'Inactivo en el ERP' : null);

export function PersonasPage() {
  const solicitudes = useDatos<{ solicitudes: Solicitud[] }>('/administracion/solicitudes');
  const { personas, carteras, listo, error, recargar, opciones, ventanas, darAcceso } = useAccesos(() => solicitudes.recargar());
  const [{ buscar: texto }, cambiar] = useFiltros({ buscar: '' });
  const [filtro, setFiltro] = useState<Filtro>(null);
  if (error) return <ErrorCarga texto={error} reintentar={recargar} />;
  if (!listo || !personas || !carteras) return <Cargando />;
  const nombre = new Map(carteras.map((cartera) => [cartera.codigo, cartera.nombre]));
  const marcas: [Exclude<Filtro, null>, number, string, string][] = [
    ['HABILITADO', personas.filter(({ estado }) => estado === 'HABILITADO').length, 'habilitado', 'habilitados'],
    ['SUSPENDIDO', personas.filter(({ estado }) => estado === 'SUSPENDIDO').length, 'suspendido', 'suspendidos'],
    ['SESION', personas.filter(({ sesion }) => sesion === 'ACTIVA').length, 'sesión activa', 'sesiones activas'],
  ];
  const visibles = personas.filter((persona) => (!filtro || (filtro === 'SESION' ? persona.sesion === 'ACTIVA' : persona.estado === filtro)) && contiene(`${persona.nombre} ${persona.cuenta}`, texto));
  const suyas = ({ rol, carteras: codigos }: Persona) => (rol === 'ADMIN' || rol === 'DISTRIBUCION' ? 'Todas las carteras'
    : codigos.length === 0 ? <span className="marca marca--pendiente">Sin carteras en el ERP</span>
      : <span title={codigos.map((codigo) => nombre.get(codigo) ?? codigo).join(', ')}>{codigos.length > 1 ? cuenta(codigos.length, 'cartera', 'carteras') : nombre.get(codigos[0]!) ?? codigos[0]}</span>);

  return (
    <div className="modulo">
      <header className="modulo__titulo">
        <div><h1>Usuarios y accesos</h1><p>Las cuentas no se eliminan: se suspenden o desactivan, y su historial queda.</p></div>
        <Button icon="pi pi-plus" label="Dar acceso" onClick={() => darAcceso()} />
      </header>
      <SolicitudesAcceso solicitudes={solicitudes.datos?.solicitudes ?? []} elegir={({ cuenta: quien, nombre: suNombre }) => darAcceso(quien, suNombre)} alCambiar={recargar} />
      <div className="pildoras" role="group" aria-label="Filtrar por estado">
        {marcas.map(([id, n, uno, varios]) => <button key={id} type="button" className="pildora" aria-pressed={filtro === id} onClick={() => setFiltro(filtro === id ? null : id)}><b>{n}</b> {n === 1 ? uno : varios}</button>)}
      </div>
      <Buscar valor={texto} alBuscar={(buscar) => cambiar({ buscar })} texto="Buscar por nombre o usuario" />
      {visibles.length === 0 ? <Vacio icono="pi-users" titulo="Nadie coincide"><p>Prueba con otro nombre o quita el filtro.</p></Vacio> : (
        <table className="rejilla">
          <thead><tr><th>Persona</th><th>Carteras</th><th>Cuenta</th><th>Sesión</th><th><span className="sr-only">Opciones</span></th></tr></thead>
          <tbody>
            {visibles.map((persona) => {
              const [estado, tono] = ESTADO[persona.estado];
              const motivo = bloqueo(persona);
              return (
                <tr key={persona.id}>
                  <td className="rejilla__principal"><span className="persona"><span className="siglas" aria-hidden="true">{iniciales(persona.nombre)}</span><span className="rejilla__dos"><strong title={persona.nombre}>{nombreCorto(persona.nombre)}</strong><small>{persona.cuenta} · {ROL[persona.rol]}</small></span></span></td>
                  <td data-titulo="Carteras">{suyas(persona)}</td>
                  <td data-titulo="Cuenta">{motivo && persona.activo ? <span className="marca marca--error">{motivo}</span> : <span className={`marca marca--${tono}`}>{estado}</span>}</td>
                  <td data-titulo="Sesión">{persona.sesion === 'ACTIVA' ? <span className="en-linea">Activa</span> : <span className="persona__sesion">{persona.ultimoIngreso ? `Último ingreso: ${fechaHora(persona.ultimoIngreso)}` : 'Nunca ingresó'}</span>}</td>
                  <td className="rejilla__abrir"><MenuPersona nombre={persona.nombre} opciones={opciones(persona)} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      {ventanas}
    </div>
  );
}
