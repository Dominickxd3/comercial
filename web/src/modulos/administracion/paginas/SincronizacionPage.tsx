import { useState } from 'react';

import { useDatos } from '../../../compartido/api/useDatos';
import { cuenta, fechaHora } from '../../../compartido/formato/fechas';
import { Cargando, ErrorCarga } from '../../../compartido/plantilla/Estados';
import { TarjetasFiltro } from '../../../compartido/plantilla/TarjetasFiltro';
import { type CambioErp, type Copia, explicar, MASIVO, porDia, resumirCopia } from '../utilidades/cambio-erp';
import './administracion.scss';

interface Ejecucion extends Copia { id: number; inicio: string; estado: 'EN_CURSO' | 'CORRECTA' | 'ERROR'; error: string | null }
interface Estado { dias: number; ultima: Ejecucion | null; correcta: { minutos: number } | null; semana: { errores: number }; ejecuciones: Ejecucion[]; cambios: Partial<Record<string, number>> }

/** Corre cada 5 minutos: con 20 sin una copia correcta, algo pasa. */
const ATRASO_MIN = 20;
/** Tope de filas que manda la API. */
const TOPE = 100;
const TIPOS: [string, string][] = [['NUEVO', 'Nuevos'], ['CARTERA', 'Cambiaron de cartera'], ['RETIRADO', 'Inactivados'], ['REACTIVADO', 'Reactivados']];
/** Cómo se ve cada cambio: nombre, ícono y tono. */
const MARCA: Record<string, [string, string, string]> = {
  NUEVO: ['Nuevo', 'pi-user-plus', 'nuevo'], CARTERA: ['Cambió de cartera', 'pi-arrow-right-arrow-left', 'cartera'], RETIRADO: ['Inactivado', 'pi-user-minus', 'sale'], REACTIVADO: ['Reactivado', 'pi-replay', 'vuelve'],
  NOMBRE: ['Nombre', 'pi-pencil', ''], SUPERVISOR: ['Supervisor', 'pi-users', ''], CLASIFICACION: ['Tipo de cliente', 'pi-tag', ''], DIRECCION: ['Dirección', 'pi-map-marker', ''], CONTACTO: ['Contacto', 'pi-phone', ''],
};
const HORA = new Intl.DateTimeFormat('es-PE', { hour: '2-digit', minute: '2-digit' });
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
        <div><h1>Sincronización con el ERP</h1><p>Qué cambió en los clientes durante los últimos {dias} días</p></div>
        <span className={`marca marca--${situacion.tono}`} role="status">{situacion.texto}</span>
      </header>
      {ultima?.estado === 'ERROR' ? <p className="aviso-error" role="alert"><strong>{fechaHora(ultima.inicio)}:</strong> {ultima.error ?? 'Sin detalle.'}</p>
        : semana.errores > 0 && <p className="modulo__nota">{cuenta(semana.errores, 'copia falló', 'copias fallaron')} en los últimos {dias} días. Las siguientes salieron bien.</p>}
      <TarjetasFiltro nombre="Tipo de cambio" valor={tipo || 'TODOS'} alElegir={(valor) => setTipo(valor === 'TODOS' ? '' : valor)} opciones={[
        { valor: 'TODOS', texto: 'Todos los cambios', icono: 'pi-sync', total },
        ...TIPOS.map(([valor, texto]) => ({ valor, texto, icono: MARCA[valor]![1], total: datos.cambios[valor] ?? 0 })),
      ]} />
      <div className="sincronia">
        <section aria-label="Cambios">
          {!cambios ? <Cargando /> : cambios.length === 0 ? <p className="modulo__nota">No hubo cambios de este tipo.</p> : porDia(cambios).map(([dia, suyos]) => (
            <div key={dia} className="sincronia__dia">
              <h2>{dia}</h2>
              <ul>{suyos.map((cambio) => {
                const [texto, icono, tono] = MARCA[cambio.tipo] ?? [cambio.tipo, 'pi-pencil', ''];
                const masivo = !tipo && cambio.juntos >= MASIVO;
                const filtrable = TIPOS.some(([id]) => id === cambio.tipo);
                return (
                  <li key={cambio.id} className={`cambio ${tono && `cambio--${tono}`}`}>
                    <i className={`pi ${icono}`} aria-hidden="true" />
                    <div>
                      <strong>{masivo ? `${n(cambio.juntos)} clientes` : cambio.cliente}</strong>
                      <span className="cambio__cartera"><i className="pi pi-briefcase" aria-hidden="true" />{masivo ? 'Varias carteras' : cambio.cartera ?? 'Sin cartera'}</span>
                      {masivo && filtrable && <button type="button" className="ver-todos" onClick={() => setTipo(cambio.tipo)}>Ver cuáles</button>}
                    </div>
                    <p><b>{texto}</b>{masivo && cambio.tipo !== 'RETIRADO' && cambio.tipo !== 'REACTIVADO' ? 'En una misma copia' : explicar(cambio)}</p>
                    <time dateTime={cambio.fecha}>{HORA.format(new Date(cambio.fecha))}</time>
                  </li>
                );
              })}</ul>
            </div>
          ))}
          {tipo && delTipo > TOPE && cambios && <p className="modulo__nota">Se muestran los {TOPE} más recientes de {n(delTipo)}.</p>}
        </section>
        <aside aria-label="Últimas copias con cambios">
          <h2>Últimas copias</h2>
          {datos.ejecuciones.length === 0 ? <p className="modulo__nota">Ninguna trajo cambios.</p> : (
            <ol className="copias">{datos.ejecuciones.map((una) => (
              <li key={una.id} className={una.estado === 'ERROR' ? 'copias__error' : ''}><strong>{una.estado === 'ERROR' ? `Falló: ${una.error ?? 'sin detalle'}` : resumirCopia(una)}</strong><time dateTime={una.inicio}>{fechaHora(una.inicio)}</time></li>
            ))}</ol>
          )}
        </aside>
      </div>
    </div>
  );
}
