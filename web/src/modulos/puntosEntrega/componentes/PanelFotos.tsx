import { useState } from 'react';
import { Button } from 'primereact/button';
import { Image } from 'primereact/image';

import { api } from '../../../compartido/api/api';
import { equipoActual } from '../../../compartido/mapas/ubicacion';
import { useAvisos } from '../../../compartido/avisos/AvisosContext';
import { useSesion } from '../../acceso/contexto/SesionContext';
import type { Cliente, Foto, Punto } from '../../cartera/tipos/cliente';
import { descartar } from '../../sinConexion/servicios/cola';
import { subirFoto } from '../servicios/puntos.service';
import { CASILLAS } from '../utilidades/tipos-foto';

interface Props { ruta: string; cliente: Cliente; punto: Punto | null; fotos: Foto[]; alCambiar: () => void; alContinuar: () => void }

/** Id en la cola de una foto que todavía no sube; 0 = ya está en el servidor. */
const enCola = (foto: Foto | null): number => (foto?.url ? Number(foto.id.replace('cola-', '')) : 0);

/** Cuatro casillas. Cada foto se guarda en cuanto se elige, sin esperar a la ubicación ni a los contactos. */
export function PanelFotos({ ruta, cliente, punto, fotos, alCambiar, alContinuar }: Props) {
  const { exito, error, preguntar } = useAvisos();
  const { usuario } = useSesion();
  const [ocupada, setOcupada] = useState<string | null>(null);

  const elegir = (tipo: Foto['tipo'], origen: Foto['origen'], anterior: Foto | null) => async (event: React.ChangeEvent<HTMLInputElement>) => {
    const archivo = event.target.files?.[0];
    event.target.value = '';
    if (!archivo) return;
    setOcupada(anterior?.id ?? tipo);
    try {
      const enEspera = enCola(anterior);
      const { enCola: sinSubir } = await subirFoto(usuario!.cuenta, ruta, cliente, punto?.id ?? null, { archivo, tipo, origen, reemplaza: enEspera ? null : anterior?.id ?? null });
      if (enEspera) await descartar(enEspera);
      exito(sinSubir ? 'Guardado en este equipo. Se subirá al volver la conexión' : anterior ? 'Foto cambiada' : 'Foto guardada');
    } catch (reason) { error(reason); }
    setOcupada(null);
    alCambiar();
  };
  async function quitar(foto: Foto) {
    const pendiente = enCola(foto);
    if (pendiente) { await descartar(pendiente); return; }
    if (!await preguntar({ titulo: 'Quitar foto', texto: 'La foto dejará de aparecer. Queda en el historial.', accion: 'Quitar', peligro: true })) return;
    try { await api(`/fotos/${foto.id}`, { metodo: 'DELETE', cuerpo: { equipo: await equipoActual() } }); exito('Foto retirada'); } catch (reason) { error(reason); }
    alCambiar();
  }

  const casilla = (tipo: Foto['tipo'], nombre: string, ayuda: string, foto: Foto | null) => {
    const subiendo = ocupada === (foto?.id ?? tipo);
    return (
      <li key={foto?.id ?? `${tipo}-vacia`} className={foto ? 'casilla' : 'casilla casilla--vacia'} aria-busy={subiendo}>
        {foto ? <Image src={foto.url ?? `/api/fotos/${foto.id}`} alt={nombre} preview loading="lazy" /> : <i className="pi pi-camera" aria-hidden="true" />}
        <strong>{nombre}</strong>
        {foto?.url && <span className="marca marca--pendiente"><i className="pi pi-cloud-upload" aria-hidden="true" /> Por subir</span>}
        {!foto && <small>{ayuda}</small>}
        {subiendo ? <p role="status"><i className="pi pi-spin pi-spinner" aria-hidden="true" /> Analizando y guardando la foto…</p> : (
          <div className="casilla__acciones">
            <label className="p-button p-button-secondary p-button-sm"><i className="pi pi-camera" aria-hidden="true" /> {foto ? 'Cambiar' : 'Tomar foto'}
              <input type="file" accept="image/*" capture="environment" aria-label={`${foto ? 'Cambiar' : 'Tomar'} foto: ${nombre}`} disabled={ocupada !== null} onChange={(event) => void elegir(tipo, 'CAMARA', foto)(event)} /></label>
            <label className="p-button p-button-secondary p-button-sm"><i className="pi pi-images" aria-hidden="true" /> Galería
              <input type="file" accept="image/jpeg,image/png,image/webp" aria-label={`Elegir de la galería: ${nombre}`} disabled={ocupada !== null} onChange={(event) => void elegir(tipo, 'GALERIA', foto)(event)} /></label>
            {foto && <Button type="button" text size="small" icon="pi pi-trash" aria-label={`Quitar foto: ${nombre}`} disabled={ocupada !== null} onClick={() => void quitar(foto)} />}
          </div>
        )}
      </li>
    );
  };

  return (
    <div>
      <p className="panel__ayuda">Al menos una para confirmar el punto. Se comprimen solas y se guardan al elegirlas.</p>
      <ul className="casillas">
        {CASILLAS.flatMap(({ tipo, nombre, ayuda }) => {
          const suyas = fotos.filter((foto) => foto.tipo === tipo || (tipo === 'OTRA' && foto.tipo === 'INTERIOR'));
          return [...suyas.map((foto) => casilla(foto.tipo, nombre, ayuda, foto)), ...(suyas.length === 0 || tipo === 'OTRA' ? [casilla(tipo, nombre, ayuda, null)] : [])];
        })}
      </ul>
      <footer className="panel__pie"><p /><Button type="button" label="Continuar a contactos" icon="pi pi-arrow-right" iconPos="right" disabled={ocupada !== null} onClick={alContinuar} /></footer>
    </div>
  );
}
