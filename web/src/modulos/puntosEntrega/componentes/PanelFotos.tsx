import { useState } from 'react';
import { Button } from 'primereact/button';
import { Image } from 'primereact/image';

import { api } from '../../../compartido/api/api';
import { CampoLista } from '../../../compartido/formulario/CampoLista';
import { equipoActual } from '../../../compartido/mapas/ubicacion';
import { useAvisos } from '../../../compartido/avisos/AvisosContext';
import { useSesion } from '../../acceso/contexto/SesionContext';
import type { Cliente, Foto, Punto } from '../../cartera/tipos/cliente';
import { descartar } from '../../sinConexion/servicios/cola';
import { subirFoto } from '../servicios/puntos.service';
import { usaCamaraDelSistema } from '../utilidades/camara';
import { nombreFoto, porAgregar, TIPOS_FOTO } from '../utilidades/tipos-foto';
import { Camara } from './Camara';

interface Props { ruta: string; cliente: Cliente; punto: Punto | null; fotos: Foto[]; alCambiar: () => void; alContinuar: () => void }

/** Marca de la foto que se está agregando. */
const NUEVA = 'nueva';

/** Id en la cola de una foto que todavía no sube; 0 = ya está en el servidor. */
const enCola = (foto: Foto | null): number => (foto?.url ? Number(foto.id.replace('cola-', '')) : 0);

/** Las fotos del punto y una sola opción para agregar otra, indicando qué muestra. Cada foto se guarda en cuanto se elige, sin esperar a la ubicación ni a los contactos. */
export function PanelFotos({ ruta, cliente, punto, fotos, alCambiar, alContinuar }: Props) {
  const { exito, error, preguntar } = useAvisos();
  const { usuario } = useSesion();
  const [ocupada, setOcupada] = useState<string | null>(null);
  const [elegido, setElegido] = useState<Foto['tipo'] | null>(null);
  const [camara, setCamara] = useState<{ tipo: Foto['tipo']; nombre: string; foto: Foto | null } | null>(null);

  const elegir = (tipo: Foto['tipo'], origen: Foto['origen'], anterior: Foto | null) => (event: React.ChangeEvent<HTMLInputElement>) => {
    const archivo = event.target.files?.[0];
    event.target.value = '';
    if (archivo) void guardar(tipo, origen, anterior, archivo);
  };
  async function guardar(tipo: Foto['tipo'], origen: Foto['origen'], anterior: Foto | null, archivo: File) {
    setOcupada(anterior?.id ?? NUEVA);
    try {
      const enEspera = enCola(anterior);
      const { enCola: sinSubir } = await subirFoto(usuario!.cuenta, ruta, cliente, punto?.id ?? null, { archivo, tipo, origen, reemplaza: enEspera ? null : anterior?.id ?? null });
      if (enEspera) await descartar(enEspera);
      exito(sinSubir ? 'Guardado en este equipo. Se subirá al volver la conexión' : anterior ? 'Foto cambiada' : 'Foto guardada');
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
  const origenes = (tipo: Foto['tipo'], nombre: string, foto: Foto | null) => (
    <>
      {usaCamaraDelSistema(navigator) ? <label className="p-button p-button-secondary p-button-sm"><i className="pi pi-camera" aria-hidden="true" /> {foto ? 'Cambiar' : 'Tomar foto'}
        <input type="file" accept="image/*" capture="environment" aria-label={`${foto ? 'Cambiar' : 'Tomar'} foto: ${nombre}`} disabled={ocupada !== null} onChange={elegir(tipo, 'CAMARA', foto)} /></label>
        : <Button type="button" severity="secondary" size="small" icon="pi pi-camera" label={foto ? 'Cambiar' : 'Tomar foto'} aria-label={`${foto ? 'Cambiar' : 'Tomar'} foto: ${nombre}`} disabled={ocupada !== null} onClick={() => setCamara({ tipo, nombre, foto })} />}
      <label className="p-button p-button-secondary p-button-sm"><i className="pi pi-images" aria-hidden="true" /> Galería
        <input type="file" accept="image/jpeg,image/png,image/webp" aria-label={`Elegir de la galería: ${nombre}`} disabled={ocupada !== null} onChange={elegir(tipo, 'GALERIA', foto)} /></label>
    </>
  );
  const guardando = <p role="status"><i className="pi pi-spin pi-spinner" aria-hidden="true" /> Analizando y guardando la foto…</p>;
  const orden = (foto: Foto) => { const lugar = TIPOS_FOTO.findIndex(({ tipo }) => tipo === foto.tipo); return lugar < 0 ? TIPOS_FOTO.length : lugar; };
  const libres = porAgregar(fotos);
  const nueva = libres.find(({ tipo }) => tipo === elegido) ?? libres[0]!;

  return (
    <div>
      <p className="panel__ayuda">Al menos una para confirmar el punto. Se comprimen solas y se guardan al elegirlas.</p>
      <ul className="casillas">
        {[...fotos].sort((a, b) => orden(a) - orden(b)).map((foto) => {
          const nombre = nombreFoto(foto.tipo);
          return (
            <li key={foto.id} className="casilla" aria-busy={ocupada === foto.id}>
              <Image src={foto.url ?? `/api/fotos/${foto.id}`} alt={nombre} preview loading="lazy" />
              <strong>{nombre}</strong>
              {foto.url && <span className="marca marca--pendiente"><i className="pi pi-cloud-upload" aria-hidden="true" /> Por subir</span>}
              {ocupada === foto.id ? guardando : (
                <div className="casilla__acciones">
                  {origenes(foto.tipo, nombre, foto)}
                  <Button type="button" text size="small" icon="pi pi-trash" aria-label={`Quitar foto: ${nombre}`} disabled={ocupada !== null} onClick={() => void quitar(foto)} />
                </div>
              )}
            </li>
          );
        })}
        <li className="casilla casilla--nueva" aria-busy={ocupada === NUEVA}>
          <strong><i className="pi pi-plus" aria-hidden="true" /> Agregar foto</strong>
          <label htmlFor="f-tipo">¿Qué se ve en la foto?</label>
          <CampoLista id="f-tipo" value={nueva.tipo} opciones={libres.map(({ tipo, nombre }) => ({ value: tipo, label: nombre }))} onChange={(tipo) => setElegido(tipo as Foto['tipo'])} />
          <small>{nueva.ayuda}</small>
          {ocupada === NUEVA ? guardando : <div className="casilla__acciones">{origenes(nueva.tipo, nueva.nombre, null)}</div>}
        </li>
      </ul>
      {camara && <Camara titulo={camara.nombre} alCerrar={() => setCamara(null)} alUsar={(archivo) => { setCamara(null); void guardar(camara.tipo, 'CAMARA', camara.foto, archivo); }} />}
      <footer className="panel__pie"><p /><Button type="button" label="Continuar a contactos" icon="pi pi-arrow-right" iconPos="right" disabled={ocupada !== null} onClick={alContinuar} /></footer>
    </div>
  );
}
