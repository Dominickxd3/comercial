import { useMemo, useRef, useState } from 'react';

import { nombreCorto, nombreEntre } from '../../../compartido/formato/nombre';
import { useDatos } from '../../../compartido/api/useDatos';
import { consulta, useFiltros } from '../../../compartido/navegacion/useFiltros';
import { CampoPeriodo } from '../../../compartido/formulario/CampoPeriodo';
import { BotonExcel } from '../../../compartido/plantilla/BotonExcel';
import { Elegir } from '../../../compartido/plantilla/Elegir';
import { Cargando, ErrorCarga, Vacio } from '../../../compartido/plantilla/Estados';
import { VentanaFlotante } from '../../../compartido/plantilla/VentanaFlotante';
import { useSesion } from '../../acceso/contexto/SesionContext';
import type { Cartera, Vendedor } from '../../cartera/tipos/cliente';
import { BarrasLado } from '../componentes/BarrasLado';
import { DetalleTrabajo, type Medida } from '../componentes/DetalleTrabajo';
import { type Columna, GraficoBarras } from '../componentes/GraficoBarras';
import { Retrato } from '../componentes/Retrato';
import { coloresDe, CON_COLOR } from '../utilidades/colores';
import { atajos, barrasDe, diasDe, esteMes, type Periodo, type Rango, rangoDe, tituloBarra, tituloDia, tituloRango } from '../utilidades/periodos';
import './reportes.scss';

type Fila = Record<Medida, number> & { clave: string; nombre: string };
interface Reporte extends Rango { periodo: Periodo; serie: { inicio: string; clientes: number; aprobados: number }[]; filas: Fila[] }
const MEDIDAS: [Medida, string][] = [['clientes', 'Clientes'], ['ubicaciones', 'Ubicaciones'], ['fotos', 'Fotografías'], ['contactos', 'Contactos'], ['clasificaciones', 'Clasificaciones'], ['aprobados', 'Aprobados'], ['observados', 'Observados']];
const REGISTRO: Medida[] = ['ubicaciones', 'fotos', 'contactos', 'clasificaciones'];
const PERIODO: Record<Periodo, string> = { dia: 'día', semana: 'semana', mes: 'mes' };

interface Abierto extends Rango { persona?: Fila; solo?: Medida }

export function ReportesPage() {
  const { usuario } = useSesion();
  const [{ desde, hasta, vendedor, cartera }, cambiar] = useFiltros({ ...esteMes(), vendedor: '', cartera: '' });
  const pedido = consulta({ desde, hasta, vendedor, cartera });
  const carteras = useDatos<{ carteras: Cartera[] }>('/carteras').datos?.carteras ?? [];
  const vendedores = useDatos<{ vendedores: Vendedor[] }>(usuario?.rol === 'ADMIN' ? '/administracion/vendedores' : null).datos?.vendedores ?? [];
  const { datos, error, recargar } = useDatos<Reporte>(`/reportes/avance?${pedido}`);
  const [elegida, setElegida] = useState('');
  const [abierto, setAbierto] = useState<Abierto | null>(null);
  const vistos = useRef<ReadonlyMap<string, string>>(new Map());
  const colores = useMemo(() => {
    const suyos = coloresDe(datos?.filas.map(({ clave }) => clave) ?? [], vistos.current);
    vistos.current = new Map([...vistos.current, ...suyos]);
    return suyos;
  }, [datos]);

  // Hasta un mes se ve por semana, día por día; más largo, una barra por semana o por mes
  const semanas = datos?.periodo === 'dia' ? barrasDe('semana', datos) : [];
  const conTrabajo = datos?.serie.at(-1)?.inicio;
  const semana = semanas.includes(elegida) ? elegida : semanas.filter((lunes) => !conTrabajo || lunes <= conTrabajo).at(-1) ?? semanas.at(-1);
  const lugar = semana ? semanas.indexOf(semana) : -1;
  const valores = (inicio: string) => { const suyo = datos?.serie.find((uno) => uno.inicio === inicio); return { clave: inicio, clientes: suyo?.clientes ?? 0, aprobados: suyo?.aprobados ?? 0 }; };
  const columnas: Columna[] = !datos ? [] : semana
    ? diasDe(semana).map((dia) => ({ ...valores(dia), titulo: tituloDia(dia)[0], fecha: tituloDia(dia)[1] }))
    : barrasDe(datos.periodo, datos).map((inicio) => ({ ...valores(inicio), titulo: tituloBarra(datos.periodo, inicio), fecha: '' }));
  const unDia = datos?.desde === datos?.hasta;
  const deLaSemana = semana && datos ? rangoDe('semana', semana, datos) : null;

  return (
    <div className="modulo">
      <header className="modulo__titulo">
        <div><h1>Reportes comerciales</h1><p>Cuántos clientes distintos trabajó cada persona</p></div>
        <BotonExcel ruta={`/reportes/avance/excel?${pedido}`} nombre="avance.xlsx" permiso="XLS_REPORTES" />
      </header>
      <div className="modulo__barra">
        <CampoPeriodo value={{ desde, hasta }} atajos={atajos()} onChange={cambiar} />
        {vendedores.length > 0 && <Elegir value={vendedor} nombre="Supervisor" onChange={(value) => cambiar({ vendedor: value })}
          options={[{ value: '', label: 'Todos los supervisores' }, ...vendedores.map(({ cuenta: quien, nombre }) => ({ value: quien, label: nombreEntre(nombre, vendedores) }))]} />}
        {carteras.length > 1 && <Elegir value={cartera} nombre="Cartera" onChange={(value) => cambiar({ cartera: value })}
          options={[{ value: '', label: 'Todas las carteras' }, ...carteras.filter(({ nombre }) => nombre).map(({ codigo, nombre }) => ({ value: codigo, label: nombre }))]} />}
      </div>
      {!datos ? error ? <ErrorCarga texto={error} reintentar={recargar} /> : <Cargando /> : (
        <>
          <section className="seccion">
            <div className="reporte-titulo">
              <div><h2>{unDia ? tituloRango(datos) : `Clientes trabajados por ${PERIODO[datos.periodo]}`}</h2>{!unDia && datos.filas.length > 0 && <p>Toca una barra para ver qué se hizo {datos.periodo === 'semana' ? 'esa semana' : `ese ${PERIODO[datos.periodo]}`}.</p>}</div>
              {!unDia && deLaSemana && <div className="reporte-semana" role="group" aria-label="Semana">
                <button type="button" aria-label="Semana anterior" disabled={lugar <= 0} onClick={() => setElegida(semanas[lugar - 1]!)}><i className="pi pi-chevron-left" aria-hidden="true" /></button>
                <strong role="status">{tituloRango(deLaSemana)}</strong>
                <button type="button" aria-label="Semana siguiente" disabled={lugar >= semanas.length - 1} onClick={() => setElegida(semanas[lugar + 1]!)}><i className="pi pi-chevron-right" aria-hidden="true" /></button>
              </div>}
            </div>
            {datos.filas.length === 0 ? <Vacio icono="pi-chart-line" titulo="Sin actividad en este período" /> : unDia ? <DetalleTrabajo pedido={pedido} colores={colores} /> : (
              <GraficoBarras columnas={columnas} alTocar={(inicio) => setAbierto(rangoDe(datos.periodo, inicio, datos))} />
            )}
          </section>
          {datos.filas.length > 0 && <div className="seccion reporte-lados">
            <BarrasLado titulo="Clientes por persona" nota={datos.filas.length > CON_COLOR ? `Las ${CON_COLOR} con más clientes. Toca un nombre para ver su detalle.` : 'Toca un nombre para ver su detalle.'}
              barras={datos.filas.slice(0, CON_COLOR).map((fila) => ({ clave: fila.clave, texto: nombreCorto(fila.nombre), valor: fila.clientes, color: colores.get(fila.clave), datos: MEDIDAS.filter(([id]) => id !== 'clientes' && fila[id] > 0).map(([id, texto]) => [texto, fila[id]]), alTocar: () => setAbierto({ desde: datos.desde, hasta: datos.hasta, persona: fila }) }))} />
            <BarrasLado titulo="Qué se registró" nota="Todo el equipo. Toca una barra para ver en qué clientes."
              barras={MEDIDAS.filter(([id]) => REGISTRO.includes(id)).map(([id, texto]) => ({ clave: id, texto, valor: datos.filas.reduce((suma, fila) => suma + fila[id], 0),
                datos: [...datos.filas].filter((fila) => fila[id] > 0).sort((a, b) => b[id] - a[id]).slice(0, CON_COLOR).map((fila) => [nombreCorto(fila.nombre), fila[id]]),
                alTocar: () => setAbierto({ desde: datos.desde, hasta: datos.hasta, solo: id }) }))} />
          </div>}
          {datos.filas.length > 0 && <section className="seccion">
            <div className="reporte-titulo"><div><h2>Resumen por persona</h2><p>{tituloRango(datos)}</p></div></div>
            <table className="rejilla">
              <thead><tr><th>Persona</th>{MEDIDAS.map(([id, texto]) => <th key={id} className="rejilla__numero">{texto}</th>)}<th><span className="sr-only">Ver detalle</span></th></tr></thead>
              <tbody>{datos.filas.map((fila) => <tr key={fila.clave} className="rejilla__abre" onClick={() => setAbierto({ desde: datos.desde, hasta: datos.hasta, persona: fila })}>
                <td className="rejilla__principal"><span className="reporte-persona"><Retrato nombre={fila.nombre} color={colores.get(fila.clave)} /><strong title={fila.nombre}>{nombreCorto(fila.nombre)}</strong></span></td>
                {MEDIDAS.map(([id, texto]) => <td key={id} data-titulo={texto} className={`rejilla__numero ${fila[id] ? '' : 'rejilla__cero'}`}>{fila[id].toLocaleString('es-PE')}</td>)}
                <td className="rejilla__abrir"><button type="button" aria-label={`Ver qué hizo ${fila.nombre}`}><i className="pi pi-chevron-right" aria-hidden="true" /></button></td></tr>)}</tbody>
              {datos.filas.length > 1 && <tfoot><tr><td className="rejilla__principal">Suma del equipo</td>{MEDIDAS.map(([id, texto]) => <td key={id} data-titulo={texto} className="rejilla__numero">{datos.filas.reduce((suma, fila) => suma + fila[id], 0).toLocaleString('es-PE')}</td>)}<td className="rejilla__abrir" /></tr></tfoot>}
            </table>
            <p className="modulo__nota">Aprobados y observados cuentan para quien registró la dirección, no para quien la revisó.</p>
          </section>}
        </>
      )}
      {abierto && <VentanaFlotante alCerrar={() => setAbierto(null)} titulo={abierto.persona
        ? <div className="reporte-quien"><Retrato nombre={abierto.persona.nombre} color={colores.get(abierto.persona.clave)} /><div><strong>{nombreCorto(abierto.persona.nombre)}</strong><small>{tituloRango(abierto)}</small></div></div>
        : abierto.solo ? <div className="reporte-quien"><div><strong>{MEDIDAS.find(([id]) => id === abierto.solo)![1]}</strong><small>{tituloRango(abierto)}</small></div></div> : tituloRango(abierto)}>
        <DetalleTrabajo una={!!abierto.persona} solo={abierto.solo} colores={colores} pedido={consulta({ desde: abierto.desde, hasta: abierto.hasta, vendedor, cartera, persona: abierto.persona?.clave ?? '' })} />
      </VentanaFlotante>}
    </div>
  );
}
