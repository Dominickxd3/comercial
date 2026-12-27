import { useState } from 'react';
import { Button } from 'primereact/button';

import { FotoGuardada } from '../../../compartido/plantilla/FotoGuardada';
import { api } from '../../../compartido/api/api';
import { CampoLista } from '../../../compartido/formulario/CampoLista';
import { equipoActual } from '../../../compartido/mapas/ubicacion';
import { useAvisos } from '../../../compartido/avisos/AvisosContext';
import { useSesion } from '../../acceso/contexto/SesionContext';
import type { Cliente, Foto, Punto } from '../../cartera/tipos/cliente';
import { Cerrado } from '../../cartera/componentes/Cerrado';
import { descartar } from '../../sinConexion/servicios/cola';
import { subirFoto } from '../servicios/puntos.service';
import { usaCamaraDelSistema } from '../utilidades/camara';
import { MAX_FOTOS, nombreFoto, repartir, TIPOS_FOTO } from '../utilidades/tipos-foto';
import { Camara } from './Camara';

interface Props { ruta: string; cliente: Cliente; punto: Punto | null; fotos: Foto[];
  /** Las guardadas ya no se cambian ni se quitan. */
  cerradas: boolean;
  /** Registro completo: tampoco se agregan. */
  completas: boolean;
  /** Lo que le permitió un administrador. Cambiar una foto es agregar la nueva y quitar la anterior. */
  agrega: boolean; quita: boolean; alCambiar: () => void; alContinuar: () => void }

/** Un lugar para agregar una foto; `tipo` es lo que la persona eligió. */
interface Recuadro { id: string; tipo: Foto['tipo'] | null }
let siguiente = 1;
const otroRecuadro = (): Recuadro => ({ id: `nueva-${siguiente++}`, tipo: null });

/** Id en la cola de una foto que todavía no sube; 0 = ya está en el servidor. */
const enCola = (foto: Foto | null): number => (foto?.url ? Number(foto.id.replace('cola-', '')) : 0);

/** Las fotos del punto y un recuadro para agregar otra, indicando qué muestra; se pueden abrir más recuadros. Cada foto se guarda en cuanto se elige, sin esperar a la ubicación ni a los contactos. */
export function PanelFotos({ ruta, cliente, punto, fotos, cerradas, completas, agrega, quita, alCambiar, alContinuar }: Props) {
  const { exito, error, preguntar } = useAvisos();
  const { usuario } = useSesion();
  const [ocupada, setOcupada] = useState<string | null>(null);
  const [recuadros, setRecuadros] = useState<Recuadro[]>(() => [otroRecuadro()]);
  const [camara, setCamara] = useState<{ tipo: Foto['tipo']; nombre: string; foto: Foto | null; lugar: string } | null>(null);

  const elegir = (tipo: Foto['tipo'], origen: Foto['origen'], anterior: Foto | null, lugar: string) => (event: React.ChangeEvent<HTMLInputElement>) => {
    const archivo = event.target.files?.[0];
    event.target.value = '';
    if (archivo) void guardar(tipo, origen, anterior, lugar, archivo);
  };
  async function guardar(tipo: Foto['tipo'], origen: Foto['origen'], anterior: Foto | null, lugar: string, archivo: File) {
    setOcupada(lugar);
    try {
      const enEspera = enCola(anterior);
      const { enCola: sinSubir } = await subirFoto(usuario!.cuenta, ruta, cliente, punto?.id ?? null, { archivo, tipo, origen, reemplaza: enEspera ? null : anterior?.id ?? null });
      if (enEspera) await descartar(enEspera);
      exito(sinSubir ? 'Guardado en este equipo. Se subirá al volver la conexión' : anterior ? 'Foto cambiada' : 'Foto guardada');
      // El recuadro usado se cierra; siempre queda uno para la siguiente
      if (!anterior) setRecuadros((antes) => { const quedan = antes.filter(({ id }) => id !== lugar); return quedan.length ? quedan : [otroRecuadro()]; });
    } catch (reason) { error(reason); }
    setOcupada(null);
    alCambiar();
  }
  async function quitar(foto: Foto) {
    const pendiente = enCola(foto);
    if (pendiente) { await descartar(pendiente); return; }
    if (!await preguntar({ titulo: 'Quitar foto', texto: 'La foto dejará de aparecer. Queda en el historial.', accion: 'Quitar', peligro: true })) return;
    try { await api(`/fotos/${foto.id}`, { metodo: 'DELETE', cuerpo: { equipo: await equipoActual() } }); exito('Foto retirada'); } catch (reason) { error(reason); }
    alCambiar();
  }

  /** Cámara y galería, iguales para agregar una foto y para cambiarla. */
  const origenes = (tipo: Foto['tipo'], nombre: string, foto: Foto | null, lugar: string) => (
    <>
      {usaCamaraDelSistema(navigator) ? <label className="p-button p-button-secondary p-button-sm"><i className="pi pi-camera" aria-hidden="true" /> {foto ? 'Cambiar' : 'Tomar foto'}
        <input type="file" accept="image/*" capture="environment" aria-label={`${foto ? 'Cambiar' : 'Tomar'} foto: ${nombre}`} disabled={ocupada !== null} onChange={elegir(tipo, 'CAMARA', foto, lugar)} /></label>
        : <Button type="button" severity="secondary" size="small" icon="pi pi-camera" label={foto ? 'Cambiar' : 'Tomar foto'} aria-label={`${foto ? 'Cambiar' : 'Tomar'} foto: ${nombre}`} disabled={ocupada !== null} onClick={() => setCamara({ tipo, nombre, foto, lugar })} />}
      <label className="p-button p-button-secondary p-button-sm"><i className="pi pi-images" aria-hidden="true" /> Galería
        <input type="file" accept="image/jpeg,image/png,image/webp" aria-label={`Elegir de la galería: ${nombre}`} disabled={ocupada !== null} onChange={elegir(tipo, 'GALERIA', foto, lugar)} /></label>
    </>
  );
  const guardando = <p role="status"><i className="pi pi-spin pi-spinner" aria-hidden="true" /> Analizando y guardando la foto…</p>;
  const orden = (foto: Foto) => { const lugar = TIPOS_FOTO.findIndex(({ tipo }) => tipo === foto.tipo); return lugar < 0 ? TIPOS_FOTO.length : lugar; };
  const turnos = repartir(fotos, recuadros.map(({ tipo }) => tipo));
  const cabeOtro = fotos.length + recuadros.length < MAX_FOTOS;

  return (
    <div>
      {!agrega && !completas ? <Cerrado>No tienes permiso para agregar fotos. Pídelo a un administrador.</Cerrado> : completas ? <Cerrado>Ya están guardadas. Podrás cambiarlas si te piden una corrección.</Cerrado>
        : <p className="panel__ayuda">Obligatoria: sin al menos una foto el registro no se completa ni se pueden guardar los contactos. Se guardan al elegirlas{cerradas ? ' y no se pueden cambiar ni quitar. Agrega todas antes de guardar el contacto: después solo se abren si te piden una corrección.' : '.'}</p>}
      <ul className="casillas">
        {[...fotos].sort((a, b) => orden(a) - orden(b)).map((foto) => {
          const nombre = nombreFoto(foto.tipo);
          return (
            <li key={foto.id} className="casilla" aria-busy={ocupada === foto.id}>
              <FotoGuardada src={foto.url ?? `/api/fotos/${foto.id}`} alt={nombre} />
              <strong>{nombre}</strong>
              {foto.url && <span className="marca marca--pendiente"><i className="pi pi-cloud-upload" aria-hidden="true" /> Por subir</span>}
              {ocupada === foto.id ? guardando : !completas && (!cerradas || foto.url) && (quita || foto.url) && (
                <div className="casilla__acciones">
                  {agrega && origenes(foto.tipo, nombre, foto, foto.id)}
                  <Button type="button" text size="small" icon="pi pi-trash" aria-label={`Quitar foto: ${nombre}`} disabled={ocupada !== null} onClick={() => void quitar(foto)} />
                </div>
              )}
            </li>
          );
        })}
        {!completas && agrega && recuadros.map(({ id }, i) => {
          const { actual, opciones } = turnos[i]!;
          return (
            <li key={id} className="casilla casilla--nueva" aria-busy={ocupada === id}>
              <div className="casilla__titulo">
                <strong>{actual.nombre}</strong>
                {recuadros.length > 1 && <Button type="button" text size="small" icon="pi pi-times" aria-label={`Quitar recuadro: ${actual.nombre}`} disabled={ocupada !== null} onClick={() => setRecuadros(recuadros.filter((uno) => uno.id !== id))} />}
              </div>
              <label htmlFor={`f-tipo-${id}`}>¿Qué se ve en la foto?</label>
              <CampoLista id={`f-tipo-${id}`} value={actual.tipo} opciones={opciones.map(({ tipo, nombre }) => ({ value: tipo, label: nombre }))} onChange={(tipo) => setRecuadros(recuadros.map((uno) => (uno.id === id ? { id, tipo: tipo as Foto['tipo'] } : uno)))} />
              <small>{actual.ayuda}</small>
              {ocupada === id ? guardando : <div className="casilla__acciones">{origenes(actual.tipo, actual.nombre, null, id)}</div>}
            </li>
          );
        })}
        {!completas && agrega && cabeOtro && <li><button type="button" className="casilla__otra" disabled={ocupada !== null} onClick={() => setRecuadros([...recuadros, otroRecuadro()])}><i className="pi pi-plus" aria-hidden="true" /> Agregar foto</button></li>}
      </ul>
      {camara && <Camara titulo={camara.nombre} alCerrar={() => setCamara(null)} alUsar={(archivo) => { setCamara(null); void guardar(camara.tipo, 'CAMARA', camara.foto, camara.lugar, archivo); }} />}
      <footer className="panel__pie"><p /><Button type="button" label="Continuar" icon="pi pi-arrow-right" iconPos="right" disabled={ocupada !== null || fotos.length === 0} onClick={alContinuar} /></footer>
    </div>
  );
}
