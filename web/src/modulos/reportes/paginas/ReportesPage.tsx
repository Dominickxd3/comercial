import { useDatos } from '../../../compartido/api/useDatos';
import { cuenta } from '../../../compartido/formato/fechas';
import { consulta, useFiltros } from '../../../compartido/navegacion/useFiltros';
import { BotonExcel } from '../../../compartido/plantilla/BotonExcel';
import { Cargando, ErrorCarga, Vacio } from '../../../compartido/plantilla/Estados';
import { type Periodo, periodos, titulo } from '../utilidades/periodos';
import './reportes.scss';

type Medida = 'clientes' | 'ubicaciones' | 'fotos' | 'contactos' | 'clasificaciones' | 'aprobados' | 'observados';
type Fila = Record<Medida, number> & { clave: string; nombre: string };
interface Reporte { desde: string; inicio: string; serie: { inicio: string; clientes: number; aprobados: number }[]; filas: Fila[] }
const MEDIDAS: [Medida, string][] = [['clientes', 'Clientes trabajados'], ['ubicaciones', 'Ubicaciones'], ['fotos', 'Fotografías'], ['contactos', 'Contactos'], ['clasificaciones', 'Clasificaciones'], ['aprobados', 'Aprobados'], ['observados', 'Observados']];
const PERIODO: [Periodo, string][] = [['dia', 'Diario'], ['semana', 'Semanal'], ['mes', 'Mensual']];
const POR: ['vendedor' | 'cartera' | 'supervisor', string][] = [['vendedor', 'Vendedor'], ['cartera', 'Cartera'], ['supervisor', 'Supervisor']];

export function ReportesPage() {
  const [filtros, cambiar] = useFiltros<{ periodo: Periodo; por: typeof POR[number][0]; fecha: string }>({ periodo: 'semana', por: 'vendedor', fecha: '' });
  const pedido = consulta(filtros);
  const { datos, error, recargar } = useDatos<Reporte>(`/reportes/avance?${pedido}`);
  const barras = datos ? periodos(filtros.periodo, datos.inicio).map((inicio) => ({ inicio, clientes: 0, aprobados: 0, ...datos.serie.find((uno) => uno.inicio === inicio) })) : [];
  const maximo = Math.max(1, ...barras.map(({ clientes }) => clientes));
  const elegido = datos?.desde.slice(0, 10);

  return (
    <div className="modulo">
      <header className="modulo__titulo">
        <div><h1>Reportes comerciales</h1><p>Cuenta clientes distintos: corregir varias veces la misma dirección vale uno.</p></div>
        <BotonExcel ruta={`/reportes/avance/excel?${pedido}`} nombre="avance.xlsx" />
      </header>
      <div className="modulo__barra">
        <div className="pildoras" role="group" aria-label="Período">{PERIODO.map(([id, texto]) => <button key={id} type="button" className="pildora" aria-pressed={filtros.periodo === id} onClick={() => cambiar({ periodo: id, fecha: '' })}>{texto}</button>)}</div>
        <span className="reporte__separa" aria-hidden="true" />
        <div className="pildoras" role="group" aria-label="Agrupar por">{POR.map(([id, texto]) => <button key={id} type="button" className="pildora" aria-pressed={filtros.por === id} onClick={() => cambiar({ por: id })}>{texto}</button>)}</div>
      </div>
      {!datos ? error ? <ErrorCarga texto={error} reintentar={recargar} /> : <Cargando /> : (
        <>
          <section className="seccion">
            <h2>Clientes trabajados por {filtros.periodo === 'dia' ? 'día' : filtros.periodo}</h2>
            <div className="barras">
              {barras.map(({ inicio, clientes, aprobados }) => {
                const texto = `${titulo(filtros.periodo, inicio)}: ${cuenta(clientes, 'cliente trabajado', 'clientes trabajados')}, ${cuenta(aprobados, 'aprobado', 'aprobados')}`;
                return (
                  <button key={inicio} type="button" className="barras__una" aria-pressed={inicio === elegido} aria-label={texto} data-detalle={texto} onClick={() => cambiar({ fecha: inicio })}>
                    <b>{clientes > 0 ? clientes.toLocaleString('es-PE') : ''}</b><span style={{ height: `${(clientes / maximo) * 100}%` }} /><small>{titulo(filtros.periodo, inicio, true)}</small>
                  </button>
                );
              })}
            </div>
            <p className="modulo__nota">Toca una barra para ver el detalle de ese período.</p>
          </section>
          <section className="seccion">
            <h2>{titulo(filtros.periodo, elegido!)}</h2>
            {datos.filas.length === 0 ? <Vacio icono="pi-chart-line" titulo="Sin actividad en este período" /> : (
              <table className="rejilla">
                <thead><tr><th>{POR.find(([id]) => id === filtros.por)![1]}</th>{MEDIDAS.map(([id, texto]) => <th key={id} className="rejilla__numero">{texto}</th>)}</tr></thead>
                <tbody>{datos.filas.map((fila) => <tr key={fila.clave}><td className="rejilla__principal"><strong>{fila.nombre}</strong></td>{MEDIDAS.map(([id, texto]) => <td key={id} data-titulo={texto} className="rejilla__numero">{fila[id].toLocaleString('es-PE')}</td>)}</tr>)}</tbody>
              </table>
            )}
            <p className="modulo__nota">Aprobados y observados cuentan para quien registró la dirección, no para quien la revisó.</p>
          </section>
        </>
      )}
    </div>
  );
}
