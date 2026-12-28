import { Link } from 'react-router-dom';

import { useDatos } from '../../../compartido/api/useDatos';
import { cuenta, fechaHora } from '../../../compartido/formato/fechas';
import { nombreCorto } from '../../../compartido/formato/nombre';
import { Cargando, ErrorCarga, Vacio } from '../../../compartido/plantilla/Estados';
import { FotoGuardada } from '../../../compartido/plantilla/FotoGuardada';
import type { EstadoPunto, Foto } from '../../cartera/tipos/cliente';
import { nombreFoto } from '../../puntosEntrega/utilidades/tipos-foto';
import { Retrato } from './Retrato';

export type Medida = 'clientes' | 'ubicaciones' | 'fotos' | 'contactos' | 'clasificaciones' | 'aprobados' | 'observados';
interface Trabajo extends Record<Medida, number> {
  clave: string; nombre: string; clienteId: number; cliente: string; activo: boolean; cartera: string | null; fecha: string; direccion: string | null; distrito: string | null; estado: EstadoPunto | null;
  observacion: string | null; contacto: string | null; cargo: string | null; telefono: string | null; imagenes: { id: string; tipo: Foto['tipo'] }[];
}
const ESTADO: Record<EstadoPunto, [string, string]> = { BORRADOR: ['Incompleto', 'pendiente'], CONFIRMADO: ['En revisión', 'espera'], OBSERVADO: ['Por corregir', 'observado'], VALIDADO: ['Aprobado', 'listo'] };
const RESUMEN: [Medida, string, string][] = [['clientes', 'Clientes', 'pi-users'], ['ubicaciones', 'Ubicaciones', 'pi-map-marker'], ['fotos', 'Fotografías', 'pi-camera'], ['contactos', 'Contactos', 'pi-phone'], ['aprobados', 'Aprobados', 'pi-check-circle']];

function Cliente({ uno }: { uno: Trabajo }) {
  const estado = uno.estado && ESTADO[uno.estado];
  return (
    <li className="trabajo">
      <header>
        <div><strong>{uno.cliente}</strong><small>{uno.cartera ?? 'Sin cartera'}</small></div>
        {estado && <span className={`marca marca--${estado[1]}`}>{estado[0]}</span>}
      </header>
      <dl>
        {uno.direccion && <div><dt><i className="pi pi-map-marker" aria-hidden="true" />Dirección</dt><dd>{[uno.direccion, uno.distrito].filter(Boolean).join(', ')}</dd></div>}
        {uno.contacto && <div><dt><i className="pi pi-phone" aria-hidden="true" />Contacto</dt><dd>{[uno.contacto, uno.cargo, uno.telefono].filter(Boolean).join(' · ')}</dd></div>}
        {uno.clasificaciones > 0 && <div><dt><i className="pi pi-tag" aria-hidden="true" />Tipo de cliente</dt><dd>Lo clasificó</dd></div>}
        {uno.observacion && <div><dt><i className="pi pi-exclamation-circle" aria-hidden="true" />Observación</dt><dd>{uno.observacion}</dd></div>}
      </dl>
      {uno.imagenes.length > 0 && <ul className="trabajo__fotos">{uno.imagenes.map(({ id, tipo }) => <li key={id}><FotoGuardada src={`/api/fotos/${id}`} alt={nombreFoto(tipo)} /><small>{nombreFoto(tipo)}</small></li>)}</ul>}
      <footer><time dateTime={uno.fecha}>Último cambio: {fechaHora(uno.fecha)}</time>{uno.activo && <Link to={`/clientes/${uno.clienteId}`}>Ver cliente<i className="pi pi-arrow-right" aria-hidden="true" /></Link>}</footer>
    </li>
  );
}

/** Qué registró cada persona, cliente por cliente. `pedido` lleva las fechas y los filtros; con `una`, su nombre ya está en el título. */
export function DetalleTrabajo({ pedido, colores, una = false, solo }: { pedido: string; colores: ReadonlyMap<string, string>; una?: boolean; /** Solo los clientes donde se registró esto. */ solo?: Medida }) {
  const { datos, error, recargar } = useDatos<{ tope: number; trabajos: Trabajo[] }>(`/reportes/detalle?${pedido}`);
  if (!datos) return error ? <ErrorCarga texto={error} reintentar={recargar} /> : <Cargando />;
  const { tope } = datos;
  const trabajos = solo ? datos.trabajos.filter((uno) => uno[solo] > 0) : datos.trabajos;
  if (trabajos.length === 0) return <Vacio icono="pi-chart-line" titulo="Sin actividad en este período" />;
  const personas = new Map<string, Trabajo[]>();
  trabajos.forEach((uno) => personas.set(uno.clave, [...(personas.get(uno.clave) ?? []), uno]));
  const cortado = datos.trabajos.length === tope;
  return (
    <div className="detalle-trabajo">
      {!cortado && !solo && <dl className="detalle-trabajo__resumen">{RESUMEN.map(([id, texto, icono]) => <div key={id}><dt><i className={`pi ${icono}`} aria-hidden="true" />{texto}</dt><dd>{trabajos.reduce((suma, uno) => suma + uno[id], 0).toLocaleString('es-PE')}</dd></div>)}</dl>}
      {[...personas].map(([clave, suyos]) => (
        <section key={clave}>
          {!una && <h3><Retrato nombre={suyos[0]!.nombre} color={colores.get(clave)} /><span title={suyos[0]!.nombre}>{nombreCorto(suyos[0]!.nombre)}</span><small>{cuenta(suyos.length, 'cliente', 'clientes')}</small></h3>}
          <ul className="detalle-trabajo__lista">{suyos.map((uno) => <Cliente key={uno.clienteId} uno={uno} />)}</ul>
        </section>
      ))}
      {cortado && <p className="modulo__nota">Se muestran los primeros {tope} clientes. Para verlos todos, acorta las fechas.</p>}
    </div>
  );
}
