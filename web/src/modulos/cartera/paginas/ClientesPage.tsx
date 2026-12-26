import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from 'primereact/button';
import { Skeleton } from 'primereact/skeleton';

import { useDatos } from '../../../compartido/api/useDatos';
import { cuenta, fechaHora } from '../../../compartido/formato/fechas';
import { useCelular } from '../../../compartido/navegacion/useCelular';
import { consulta, useFiltros } from '../../../compartido/navegacion/useFiltros';
import { BotonExcel } from '../../../compartido/plantilla/BotonExcel';
import { Buscar } from '../../../compartido/plantilla/Buscar';
import { ErrorCarga, Vacio } from '../../../compartido/plantilla/Estados';
import { Paginas } from '../../../compartido/plantilla/Paginas';
import { useSesion } from '../../acceso/contexto/SesionContext';
import { type FiltrosLista, FiltrosClientes, SIN_FILTROS } from '../componentes/FiltrosClientes';
import { PanelCliente } from '../componentes/PanelCliente';
import type { Cartera, ClienteLista, Resumen, Vendedor } from '../tipos/cliente';
import { FILTROS, situaciones, TIPO } from '../utilidades/pendientes';
import './clientes.scss';

const POR_PAGINA = 50;
const TEXTO = { completo: 'Completo', pendiente: 'Pendiente', corregir: 'Corregir' };

export function ClientesPage() {
  const { usuario } = useSesion();
  const navegar = useNavigate();
  const celular = useCelular();
  const vendedor = usuario?.rol === 'VENDEDOR';
  const [filtros, fijar] = useFiltros(SIN_FILTROS);
  const [abrirFiltros, setAbrirFiltros] = useState(false);
  const [abierto, setAbierto] = useState<number | null>(null);
  const cambiar = (cambio: Partial<FiltrosLista>) => fijar({ pagina: 1, ...cambio });

  const { buscar, filtro, pagina, ...ambito } = filtros;
  const carteras = useDatos<{ carteras: Cartera[] }>('/carteras').datos?.carteras ?? [];
  const vendedores = useDatos<{ vendedores: Vendedor[] }>(usuario?.rol === 'ADMIN' ? '/administracion/vendedores' : null).datos?.vendedores ?? [];
  const resumen = useDatos<Resumen>(`/resumen?${consulta(ambito)}`).datos;
  const pedido = consulta({ ...ambito, filtro, q: buscar });
  const lista = useDatos<{ total: number; clientes: ClienteLista[] }>(`/clientes?${pedido}&pagina=${pagina}`);

  // El vendedor viene a registrar: va directo a la ficha. Los demás consultan sin salir de la lista
  const abrir = (id: number) => (vendedor || celular ? navegar(`/clientes/${id}`) : setAbierto(id));
  const puestos = ([
    ['filtro', filtro !== 'todos' && FILTROS.find(({ id }) => id === filtro)?.texto], ['vendedor', filtros.vendedor && (vendedores.find((uno) => uno.cuenta === filtros.vendedor)?.nombre ?? filtros.vendedor)],
    ['supervisor', filtros.supervisor && `Supervisor ${filtros.supervisor}`], ['cartera', filtros.cartera && (carteras.find(({ codigo }) => codigo === filtros.cartera)?.nombre ?? 'Sin cartera')],
    ['tipo', filtros.tipo && TIPO[filtros.tipo as keyof typeof TIPO]], ['principal', filtros.principal && 'Terceros de un principal'],
  ] as [keyof FiltrosLista, string | false | undefined][]).filter(([, texto]) => texto);
  const quitar = (clave: keyof FiltrosLista) => cambiar({ [clave]: SIN_FILTROS[clave] });
  const kpi = (id: 'pendientes' | 'sin_clasificar', texto: string) => (
    <button type="button" className="indicador" aria-pressed={filtro === id} onClick={() => cambiar({ filtro: filtro === id ? 'todos' : id })}><span>{texto}</span><strong>{resumen ? resumen.conteos[id].toLocaleString('es-PE') : '…'}</strong></button>
  );

  return (
    <div className="modulo">
      <header className="modulo__titulo">
        <div><h1>{vendedor ? 'Mis clientes' : 'Clientes'}</h1><p>{lista.datos ? cuenta(lista.datos.total, 'registro', 'registros') : 'Buscando…'}{resumen && ` · Datos del ERP: ${fechaHora(resumen.sincronizado)}`}</p></div>
        <BotonExcel ruta={`/exportacion/clientes?${pedido}`} nombre="clientes.xlsx" />
      </header>
      <div className="indicadores clientes__kpis">{kpi('pendientes', 'Pendientes')}{kpi('sin_clasificar', 'Sin clasificar')}</div>
      <div className="modulo__barra clientes__barra">
        <Buscar valor={buscar} texto="Buscar cliente, RUC o correlativo" alBuscar={(texto) => cambiar({ buscar: texto })} />
        <Button severity="secondary" icon="pi pi-sliders-h" label={puestos.length ? `Filtros (${puestos.length})` : 'Filtros'} aria-haspopup="dialog" onClick={() => setAbrirFiltros(true)} />
      </div>
      {puestos.length > 0 && <div className="pildoras">{puestos.map(([clave, texto]) => <button key={clave} type="button" className="pildora" aria-label={`Quitar el filtro ${texto}`} onClick={() => quitar(clave)}>{texto} <i className="pi pi-times" aria-hidden="true" /></button>)}</div>}
      {filtro === 'duplicados' && <p className="modulo__nota">Comparten el mismo RUC o DNI. Se muestran para revisarlos: el portal no los une, porque el ERP los maneja por separado.</p>}

      {lista.error && !lista.datos && <ErrorCarga texto={lista.error} reintentar={lista.recargar} />}
      {lista.cargando && <div className="clientes__lista clientes__lista--una" role="status" aria-label="Cargando clientes">{Array.from({ length: 8 }, (_, i) => <Skeleton key={i} height="56px" />)}</div>}
      {lista.datos?.total === 0 && (buscar || puestos.length
        ? <Vacio icono="pi-users" titulo="Ningún cliente coincide"><p>Prueba con otra palabra o quita los filtros.</p></Vacio>
        : <Vacio icono="pi-users" titulo="Todavía no tienes clientes asignados"><p>Pide a un administrador que te asigne tu cartera.</p></Vacio>)}
      {lista.datos && lista.datos.total > 0 && (
        <>
          <table className="rejilla clientes__tabla">
            <thead><tr><th>Cliente</th>{!vendedor && <th>Cartera</th>}<th>Ubicación</th><th>Fotos</th><th>Contacto</th><th><span className="sr-only">Abrir</span></th></tr></thead>
            <tbody>
              {lista.datos.clientes.map((cliente) => (
                <tr key={cliente.id} className="rejilla__abre" aria-selected={abierto === cliente.id} onClick={() => abrir(cliente.id)}>
                  <td className="rejilla__principal"><span className="rejilla__dos"><strong>{cliente.nombre} {cliente.nuevo && <span className="marca marca--nuevo">Nuevo</span>}</strong>
                    <small>{[String(cliente.id).padStart(6, '0'), cliente.principal ? `Tercero de ${cliente.principal}` : TIPO[cliente.tipo], filtro === 'duplicados' && cliente.ruc].filter(Boolean).join(' · ')}</small></span></td>
                  {!vendedor && <td data-titulo="Cartera">{cliente.cartera ?? 'Sin cartera'}</td>}
                  {Object.entries(situaciones(cliente)).map(([nombre, estado]) => <td key={nombre} data-titulo={nombre}><span className={`punto-estado punto-estado--${estado}`} title={TEXTO[estado]}><span>{TEXTO[estado]}</span></span></td>)}
                  <td className="rejilla__abrir"><button type="button" aria-label={`Abrir ${cliente.nombre}`}><i className="pi pi-chevron-right" aria-hidden="true" /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="leyenda clientes__leyenda"><span className="punto-estado punto-estado--completo">Completo</span><span className="punto-estado punto-estado--pendiente">Pendiente</span><span className="punto-estado punto-estado--corregir">Corregir</span></p>
          <Paginas pagina={pagina} porPagina={POR_PAGINA} total={lista.datos.total} alCambiar={(otra) => fijar({ pagina: otra })} />
        </>
      )}
      {abrirFiltros && <FiltrosClientes filtros={filtros} cambiar={cambiar} carteras={carteras} vendedores={vendedores} revisor={!vendedor} conteos={resumen?.conteos} total={lista.datos?.total} alCerrar={() => setAbrirFiltros(false)} />}
      {abierto !== null && <PanelCliente id={abierto} alCerrar={() => setAbierto(null)} alCambiar={lista.recargar} alVerTerceros={(id) => { setAbierto(null); cambiar({ ...SIN_FILTROS, principal: String(id) }); }} />}
    </div>
  );
}
