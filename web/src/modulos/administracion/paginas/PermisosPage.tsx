import { useState } from 'react';
import { Button } from 'primereact/button';

import { useDatos } from '../../../compartido/api/useDatos';
import { nombreCorto } from '../../../compartido/formato/nombre';
import { useFiltros } from '../../../compartido/navegacion/useFiltros';
import { Buscar } from '../../../compartido/plantilla/Buscar';
import { Cargando, ErrorCarga, Vacio } from '../../../compartido/plantilla/Estados';
import { contiene } from '../../cartera/utilidades/carteras';
import { PermisosPersona } from '../componentes/PermisosPersona';
import { useAccesos } from '../hooks/useAccesos';
import { useVendedores } from '../hooks/useVendedores';
import { ROL } from '../servicios/tipos';
import { GRUPOS, personalizado, type PersonaPermisos, resumenDe } from '../utilidades/permisos';
import './administracion.scss';

type Filtro = '' | 'VENDEDOR' | 'SUPERVISOR' | 'DISTRIBUCION' | 'PERSONALIZADO' | 'SIN_ACCESO';
const FILTROS: [Filtro, string][] = [['', 'Todos'], ['VENDEDOR', 'Vendedores'], ['SUPERVISOR', 'Supervisores'], ['DISTRIBUCION', 'Distribución'], ['PERSONALIZADO', 'Personalizados'], ['SIN_ACCESO', 'Sin acceso']];
const entra = (persona: PersonaPermisos, filtro: Filtro) => !filtro || (filtro === 'PERSONALIZADO' ? personalizado(persona) : persona.rol === filtro);

/** También salen los vendedores del ERP que todavía no entran al portal, para darles acceso desde aquí. */
export function PermisosPage() {
  const { datos, error, recargar } = useDatos<{ listo: boolean; personas: PersonaPermisos[] }>('/administracion/permisos');
  const vendedores = useVendedores();
  const accesos = useAccesos(() => { recargar(); vendedores.recargar(); });
  const [{ buscar: texto }, cambiar] = useFiltros({ buscar: '' });
  const [filtro, setFiltro] = useState<Filtro>('');
  const [abierta, setAbierta] = useState<number | null>(null);
  if (!datos) return error ? <ErrorCarga texto={error} reintentar={recargar} /> : <Cargando />;
  const { listo, personas } = datos;
  const conCuenta = new Set([...personas, ...(accesos.personas ?? [])].map(({ cuenta }) => cuenta));
  const sinAcceso = accesos.personas ? (vendedores.lista ?? []).filter(({ cuenta, acceso }) => !acceso && !conCuenta.has(cuenta)) : [];
  const porDar = filtro && filtro !== 'VENDEDOR' && filtro !== 'SIN_ACCESO' ? [] : sinAcceso.filter(({ nombre, cuenta }) => contiene(`${nombre} ${cuenta}`, texto));
  const total = personas.length + sinAcceso.length;
  const cuantosHay = (id: Filtro) => personas.filter((persona) => entra(persona, id)).length + (!id || id === 'VENDEDOR' || id === 'SIN_ACCESO' ? sinAcceso.length : 0);
  const visibles = personas.filter((persona) => entra(persona, filtro) && contiene(`${persona.nombre} ${persona.cuenta}`, texto));
  // Sin botones que no llevan a nadie
  const filtros = FILTROS.map(([id, nombre]) => ({ id, nombre, cuantos: cuantosHay(id) })).filter(({ id, cuantos }) => !id || id === filtro || (cuantos > 0 && cuantos < total));
  const elegida = personas.find(({ id }) => id === abierta);

  return (
    <div className="modulo">
      <header className="modulo__titulo"><div><h1>Permisos</h1><p>Qué ve y qué puede hacer cada persona. Los administradores pueden todo.</p></div>
        <Button severity="secondary" icon="pi pi-user-plus" label="Dar acceso" disabled={!accesos.listo} onClick={() => accesos.darAcceso()} /></header>
      {!listo && <p className="aviso-error" role="alert">Para cambiar permisos falta ejecutar de nuevo el script 015 en la base: ahora incluye la lista detallada.</p>}
      <div className="modulo__barra">
        <Buscar valor={texto} alBuscar={(buscar) => cambiar({ buscar })} texto="Buscar por nombre o usuario" />
        {filtros.length > 1 && <div className="pildoras" role="group" aria-label="Filtrar personas">
          {filtros.map(({ id, nombre, cuantos }) => <button key={id} type="button" className="pildora" aria-pressed={filtro === id} onClick={() => setFiltro(id)}>{nombre} <b>{cuantos}</b></button>)}
        </div>}
      </div>
      {visibles.length + porDar.length === 0 ? <Vacio icono="pi-users" titulo="Nadie coincide"><p>Prueba con otro nombre o quita el filtro.</p></Vacio> : (
        <table className="rejilla tabla-permisos">
          <thead><tr><th>Persona</th>{GRUPOS.map(({ titulo }) => <th key={titulo}>{titulo}</th>)}<th><span className="sr-only">Cambiar</span></th></tr></thead>
          <tbody>{visibles.map((persona) => (
            <tr key={persona.id} onClick={() => setAbierta(persona.id)}>
              <td className="rejilla__principal"><span className="rejilla__dos"><strong title={persona.nombre}>{nombreCorto(persona.nombre)}</strong><small>{ROL[persona.rol]}{personalizado(persona) && <em> · Personalizado</em>}</small></span></td>
              {resumenDe(persona).map(({ titulo, estado, texto }) => (
                <td key={titulo} data-titulo={titulo}><span className={`alcance alcance--${estado}`}>{estado !== 'parte' && <i className={`pi ${estado === 'todo' ? 'pi-check' : 'pi-minus'}`} aria-hidden="true" />}{texto}</span></td>
              ))}
              <td className="rejilla__abrir"><button type="button" className="boton-mas" aria-label={`Cambiar permisos de ${persona.nombre}`} onClick={(event) => { event.stopPropagation(); setAbierta(persona.id); }}><i className="pi pi-pencil" aria-hidden="true" /></button></td>
            </tr>
          ))}
          {porDar.map(({ cuenta, nombre }) => (
            <tr key={cuenta} className="tabla-permisos__sin" onClick={() => accesos.darAcceso(cuenta)}>
              <td className="rejilla__principal"><span className="rejilla__dos"><strong title={nombre}>{nombreCorto(nombre)}</strong><small>Vendedor</small></span></td>
              <td colSpan={GRUPOS.length + 1}><div><span className="marca marca--pendiente"><i className="pi pi-lock" aria-hidden="true" /> Sin acceso</span>
                <Button type="button" text size="small" icon="pi pi-plus" label="Dar acceso" aria-label={`Dar acceso a ${nombre}`} onClick={(event) => { event.stopPropagation(); accesos.darAcceso(cuenta); }} /></div></td>
            </tr>
          ))}</tbody>
        </table>
      )}
      {accesos.ventanas}
      {elegida && <PermisosPersona key={elegida.id} persona={elegida} listo={listo} alCerrar={() => setAbierta(null)} alGuardar={() => { setAbierta(null); recargar(); }} />}
    </div>
  );
}
