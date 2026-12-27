import { nombreCorto, nombreEntre } from '../../../compartido/formato/nombre';
import { useDatos } from '../../../compartido/api/useDatos';
import { cuenta } from '../../../compartido/formato/fechas';
import { consulta, useFiltros } from '../../../compartido/navegacion/useFiltros';
import { CampoPeriodo } from '../../../compartido/formulario/CampoPeriodo';
import { Barras } from '../../../compartido/plantilla/Barras';
import { BotonExcel } from '../../../compartido/plantilla/BotonExcel';
import { Elegir } from '../../../compartido/plantilla/Elegir';
import { Cargando, ErrorCarga, Vacio } from '../../../compartido/plantilla/Estados';
import { useSesion } from '../../acceso/contexto/SesionContext';
import type { Cartera, Vendedor } from '../../cartera/tipos/cliente';
import { atajos, barrasDe, esteMes, type Periodo, type Rango, rangoDe, tituloBarra, tituloRango } from '../utilidades/periodos';

type Medida = 'clientes' | 'ubicaciones' | 'fotos' | 'contactos' | 'clasificaciones' | 'aprobados' | 'observados';
type Fila = Record<Medida, number> & { clave: string; nombre: string };
interface Reporte extends Rango { periodo: Periodo; serie: { inicio: string; clientes: number; aprobados: number }[]; filas: Fila[] }
const MEDIDAS: [Medida, string][] = [['clientes', 'Clientes'], ['ubicaciones', 'Ubicaciones'], ['fotos', 'Fotografías'], ['contactos', 'Contactos'], ['clasificaciones', 'Clasificaciones'], ['aprobados', 'Aprobados'], ['observados', 'Observados']];
const PERIODO: Record<Periodo, string> = { dia: 'día', semana: 'semana', mes: 'mes' };

export function ReportesPage() {
  const { usuario } = useSesion();
  const [{ desde, hasta, vendedor, cartera }, cambiar] = useFiltros({ ...esteMes(), vendedor: '', cartera: '' });
  const pedido = consulta({ desde, hasta, vendedor, cartera });
  const carteras = useDatos<{ carteras: Cartera[] }>('/carteras').datos?.carteras ?? [];
  const vendedores = useDatos<{ vendedores: Vendedor[] }>(usuario?.rol === 'ADMIN' ? '/administracion/vendedores' : null).datos?.vendedores ?? [];
  const { datos, error, recargar } = useDatos<Reporte>(`/reportes/avance?${pedido}`);
  const barras = datos ? barrasDe(datos.periodo, datos).map((inicio) => ({ inicio, clientes: 0, aprobados: 0, ...datos.serie.find((uno) => uno.inicio === inicio) })) : [];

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
            <h2>{tituloRango(datos)}</h2>
            {datos.filas.length === 0 ? <Vacio icono="pi-chart-line" titulo="Sin actividad en este período" /> : (
              <table className="rejilla">
                <thead><tr><th>Persona</th>{MEDIDAS.map(([id, texto]) => <th key={id} className="rejilla__numero">{texto}</th>)}</tr></thead>
                <tbody>{datos.filas.map((fila) => <tr key={fila.clave}><td className="rejilla__principal"><strong title={fila.nombre}>{nombreCorto(fila.nombre)}</strong></td>{MEDIDAS.map(([id, texto]) => <td key={id} data-titulo={texto} className={`rejilla__numero ${fila[id] ? '' : 'rejilla__cero'}`}>{fila[id].toLocaleString('es-PE')}</td>)}</tr>)}</tbody>
                {datos.filas.length > 1 && <tfoot><tr><td className="rejilla__principal">Suma del equipo</td>{MEDIDAS.map(([id, texto]) => <td key={id} data-titulo={texto} className="rejilla__numero">{datos.filas.reduce((suma, fila) => suma + fila[id], 0).toLocaleString('es-PE')}</td>)}</tr></tfoot>}
              </table>
            )}
            <p className="modulo__nota">Aprobados y observados cuentan para quien registró la dirección, no para quien la revisó.</p>
          </section>
          {barras.length > 1 && <section className="seccion seccion--grafico">
            <h2>Clientes trabajados por {PERIODO[datos.periodo]}</h2>
            <Barras alTocar={(inicio) => cambiar(rangoDe(datos.periodo, inicio, datos))} barras={barras.map(({ inicio, clientes, aprobados }) => ({ clave: inicio, valor: clientes, titulo: tituloBarra(datos.periodo, inicio),
              detalle: `${tituloRango(rangoDe(datos.periodo, inicio, datos))}: ${cuenta(clientes, 'cliente trabajado', 'clientes trabajados')}, ${cuenta(aprobados, 'aprobado', 'aprobados')}` }))} />
            <p className="modulo__nota">Toca una barra para ver solo {datos.periodo === 'semana' ? 'esa semana' : `ese ${PERIODO[datos.periodo]}`}.</p>
          </section>}
        </>
      )}
    </div>
  );
}
