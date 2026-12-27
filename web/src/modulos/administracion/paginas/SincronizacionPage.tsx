import { useState } from 'react';

import { useDatos } from '../../../compartido/api/useDatos';
import { cuenta, fechaHora } from '../../../compartido/formato/fechas';
import { Cargando, ErrorCarga } from '../../../compartido/plantilla/Estados';
import { type CambioErp, type Copia, explicar, MASIVO, resumirCopia } from '../utilidades/cambio-erp';
import './administracion.scss';

interface Ejecucion extends Copia { id: number; inicio: string; estado: 'EN_CURSO' | 'CORRECTA' | 'ERROR'; error: string | null }
interface Estado { dias: number; ultima: Ejecucion | null; correcta: { minutos: number } | null; semana: { errores: number }; ejecuciones: Ejecucion[]; cambios: Partial<Record<string, number>> }

/** Corre cada 5 minutos: con 20 sin una copia correcta, algo pasa. */
const ATRASO_MIN = 20;
/** Tope de filas que manda la API. */
const TOPE = 100;
const TIPOS: [string, string][] = [['NUEVO', 'Nuevos'], ['CARTERA', 'Cambiaron de cartera'], ['RETIRADO', 'Inactivados'], ['REACTIVADO', 'Reactivados']];
const MARCA: Record<string, [string, string]> = {
  NUEVO: ['Nuevo', 'nuevo'], CARTERA: ['Cartera', 'revision'], RETIRADO: ['Inactivado', 'pendiente'], REACTIVADO: ['Reactivado', 'listo'], NOMBRE: ['Nombre', ''],
  SUPERVISOR: ['Supervisor', ''], CLASIFICACION: ['Tipo de cliente', ''], DIRECCION: ['Dirección', ''], CONTACTO: ['Contacto', ''],
};
const n = (valor: number | undefined): string => (valor ?? 0).toLocaleString('es-PE');

export function SincronizacionPage() {
  const [tipo, setTipo] = useState('');
  const { datos, error, recargar } = useDatos<Estado>('/administracion/sincronizacion');
  const cambios = useDatos<{ cambios: CambioErp[] }>(`/administracion/sincronizacion/cambios?tipo=${tipo}`).datos?.cambios;
  if (!datos) return error ? <ErrorCarga texto={error} reintentar={recargar} /> : <Cargando />;
  const { ultima, correcta, semana, dias } = datos;
  const situacion = ultima?.estado === 'ERROR' ? { tono: 'error', texto: 'La última copia falló' } : !correcta || correcta.minutos > ATRASO_MIN ? { tono: 'pendiente', texto: 'Atrasada' } : { tono: 'listo', texto: 'Al día' };
  const total = Object.values(datos.cambios).reduce<number>((suma, uno) => suma + (uno ?? 0), 0);
  const delTipo = datos.cambios[tipo] ?? 0;

  return (
    <div className="modulo">
      <header className="modulo__titulo">
        <h1>Sincronización con el ERP</h1>
        <span className={`marca marca--${situacion.tono}`} role="status">{situacion.texto}</span>
      </header>
      {ultima?.estado === 'ERROR' ? <p className="aviso-error" role="alert"><strong>{fechaHora(ultima.inicio)}:</strong> {ultima.error ?? 'Sin detalle.'}</p>
        : semana.errores > 0 && <p className="modulo__nota">{cuenta(semana.errores, 'copia falló', 'copias fallaron')} en los últimos {dias} días. Las siguientes salieron bien.</p>}
      <section className="seccion">
        <h2>Qué cambió en los últimos {dias} días</h2>
        <div className="pildoras" role="group" aria-label="Tipo de cambio">
          <button type="button" className="pildora" aria-pressed={!tipo} onClick={() => setTipo('')}>Todos <b>{n(total)}</b></button>
          {TIPOS.map(([id, texto]) => <button key={id} type="button" className="pildora" aria-pressed={tipo === id} onClick={() => setTipo(tipo === id ? '' : id)}>{texto} <b>{n(datos.cambios[id])}</b></button>)}
        </div>
        {!cambios ? <Cargando /> : cambios.length === 0 ? <p className="modulo__nota">No hubo cambios de este tipo.</p> : (
          <table className="rejilla tabla-cambios">
            <thead><tr><th>Cliente</th><th>Cambio</th><th>Detalle</th><th>Fecha</th></tr></thead>
            <tbody>{cambios.map((cambio) => {
              const [texto, tono] = MARCA[cambio.tipo] ?? [cambio.tipo, ''];
              const masivo = !tipo && cambio.juntos >= MASIVO;
              const filtrable = TIPOS.some(([id]) => id === cambio.tipo);
              return (
                <tr key={cambio.id}>
                  <td className="rejilla__principal"><strong>{masivo ? `${n(cambio.juntos)} clientes` : cambio.cliente}</strong>{masivo && filtrable && <button type="button" className="ver-todos" onClick={() => setTipo(cambio.tipo)}>Ver cuáles</button>}</td>
                  <td data-titulo="Cambio"><span className={`marca marca--${tono}`}>{texto}</span></td>
                  <td data-titulo="Detalle">{masivo && cambio.tipo !== 'RETIRADO' && cambio.tipo !== 'REACTIVADO' ? 'En una misma copia' : explicar(cambio)}</td>
                  <td data-titulo="Fecha">{fechaHora(cambio.fecha)}</td>
                </tr>
              );
            })}</tbody>
          </table>
        )}
        {tipo && delTipo > TOPE && cambios && <p className="modulo__nota">Se muestran los {TOPE} más recientes de {n(delTipo)}.</p>}
      </section>
      <section className="seccion">
        <h2>Últimas copias con cambios</h2>
        {datos.ejecuciones.length === 0 ? <p className="modulo__nota">Ninguna trajo cambios.</p> : (
          <ul className="copias">{datos.ejecuciones.map((una) => (
            <li key={una.id}><time dateTime={una.inicio}>{fechaHora(una.inicio)}</time>{una.estado === 'ERROR' ? <span className="copias__error"><i className="pi pi-exclamation-circle" aria-hidden="true" /> Falló: {una.error ?? 'sin detalle'}</span> : <span>{resumirCopia(una)}</span>}</li>
          ))}</ul>
        )}
      </section>
    </div>
  );
}
