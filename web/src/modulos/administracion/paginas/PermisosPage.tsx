import { useState } from 'react';

import { useDatos } from '../../../compartido/api/useDatos';
import { nombreCorto } from '../../../compartido/formato/nombre';
import { useFiltros } from '../../../compartido/navegacion/useFiltros';
import { Buscar } from '../../../compartido/plantilla/Buscar';
import { Cargando, ErrorCarga, Vacio } from '../../../compartido/plantilla/Estados';
import { contiene } from '../../cartera/utilidades/carteras';
import { PermisosPersona } from '../componentes/PermisosPersona';
import { ROL } from '../servicios/tipos';
import { GRUPOS, personalizado, type PersonaPermisos, resumenDe } from '../utilidades/permisos';
import './administracion.scss';

type Filtro = '' | 'VENDEDOR' | 'SUPERVISOR' | 'DISTRIBUCION' | 'PERSONALIZADO';
const FILTROS: [Filtro, string][] = [['', 'Todos'], ['VENDEDOR', 'Vendedores'], ['SUPERVISOR', 'Supervisores'], ['DISTRIBUCION', 'Distribución'], ['PERSONALIZADO', 'Personalizados']];
const entra = (persona: PersonaPermisos, filtro: Filtro) => !filtro || (filtro === 'PERSONALIZADO' ? personalizado(persona) : persona.rol === filtro);

export function PermisosPage() {
  const { datos, error, recargar } = useDatos<{ listo: boolean; personas: PersonaPermisos[] }>('/administracion/permisos');
  const [{ buscar: texto }, cambiar] = useFiltros({ buscar: '' });
  const [filtro, setFiltro] = useState<Filtro>('');
  const [abierta, setAbierta] = useState<number | null>(null);
  if (!datos) return error ? <ErrorCarga texto={error} reintentar={recargar} /> : <Cargando />;
  const { listo, personas } = datos;
  const visibles = personas.filter((persona) => entra(persona, filtro) && contiene(`${persona.nombre} ${persona.cuenta}`, texto));
  // Sin botones que no llevan a nadie
  const filtros = FILTROS.map(([id, nombre]) => ({ id, nombre, cuantos: personas.filter((persona) => entra(persona, id)).length })).filter(({ id, cuantos }) => !id || id === filtro || (cuantos > 0 && cuantos < personas.length));
  const elegida = personas.find(({ id }) => id === abierta);

  return (
    <div className="modulo">
      <header className="modulo__titulo"><div><h1>Permisos</h1><p>Qué ve y qué puede hacer cada persona. Los administradores pueden todo.</p></div></header>
      {!listo && <p className="aviso-error" role="alert">Para cambiar permisos falta ejecutar de nuevo el script 015 en la base: ahora incluye la lista detallada.</p>}
      <div className="modulo__barra">
        <Buscar valor={texto} alBuscar={(buscar) => cambiar({ buscar })} texto="Buscar por nombre o usuario" />
        {filtros.length > 1 && <div className="pildoras" role="group" aria-label="Filtrar personas">
          {filtros.map(({ id, nombre, cuantos }) => <button key={id} type="button" className="pildora" aria-pressed={filtro === id} onClick={() => setFiltro(id)}>{nombre} <b>{cuantos}</b></button>)}
        </div>}
      </div>
      {visibles.length === 0 ? <Vacio icono="pi-users" titulo="Nadie coincide"><p>Prueba con otro nombre o quita el filtro.</p></Vacio> : (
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
          ))}</tbody>
        </table>
      )}
      {elegida && <PermisosPersona key={elegida.id} persona={elegida} listo={listo} alCerrar={() => setAbierta(null)} alGuardar={() => { setAbierta(null); recargar(); }} />}
    </div>
  );
}
