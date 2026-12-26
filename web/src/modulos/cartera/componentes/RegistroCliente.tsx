import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button } from 'primereact/button';

import { api } from '../../../compartido/api/api';
import { equipoActual } from '../../../compartido/mapas/ubicacion';
import { useAvisos } from '../../../compartido/avisos/AvisosContext';
import { PanelContactos } from '../../contactos/componentes/PanelContactos';
import { PanelFotos } from '../../puntosEntrega/componentes/PanelFotos';
import { PanelUbicacion } from '../../puntosEntrega/componentes/PanelUbicacion';
import { reenviar } from '../../puntosEntrega/servicios/puntos.service';
import type { Cliente, Contacto, Foto, Punto } from '../tipos/cliente';
import { DatosErp } from './DatosErp';
import { Historial } from './Historial';

export const PESTANAS = [
  { id: 'ubicacion', texto: 'Ubicación', icono: 'pi-map-marker', titulo: 'Dirección de entrega' },
  { id: 'fotografias', texto: 'Fotografías', icono: 'pi-camera', titulo: 'Evidencia del establecimiento' },
  { id: 'contactos', texto: 'Contactos', icono: 'pi-user', titulo: 'Contacto comercial' },
] as const;
type Pestana = typeof PESTANAS[number]['id'];

interface Props { ruta: string; version: number; cliente: Cliente; puntos: Punto[]; fotos: Foto[]; contactos: Contacto[]; alCambiar: () => void }

/** Tres apartados independientes: cada uno se guarda solo, en cualquier orden. */
export function RegistroCliente({ ruta, version, cliente, puntos, fotos, contactos, alCambiar }: Props) {
  const { exito, error, preguntar } = useAvisos();
  const [parametros, setParametros] = useSearchParams();
  const [enviando, setEnviando] = useState(false);
  const pestana = PESTANAS.find(({ id }) => id === parametros.get('editar')) ?? PESTANAS[0];
  const pedido = parametros.get('punto');
  const nuevo = pedido === 'nuevo' && puntos.length > 0;
  const punto = nuevo ? null : puntos.find(({ id }) => String(id) === pedido) ?? puntos.find(({ principal }) => principal) ?? puntos[0] ?? null;
  const suyas = fotos.filter(({ puntoId }) => puntoId === punto?.id);
  const ir = (id: Pestana, otro: string | null = nuevo ? null : pedido) => setParametros({ editar: id, ...(otro && { punto: otro }) }, { replace: true });

  const marca = {
    ubicacion: !punto || punto.latitude === null ? { texto: 'Sin registrar', tono: 'sin-registrar' } : punto.estado === 'BORRADOR' ? { texto: 'Guardada, falta una foto', tono: 'listo' }
      : punto.estado === 'OBSERVADO' ? { texto: 'Observado', tono: 'observado' } : { texto: 'Registrada', tono: 'listo' },
    fotografias: suyas.length ? { texto: suyas.length === 1 ? '1 foto' : `${suyas.length} fotos`, tono: 'listo' } : { texto: 'Sin registrar', tono: 'sin-registrar' },
    contactos: contactos.length ? { texto: 'Registrado', tono: 'listo' } : { texto: 'Sin registrar', tono: 'sin-registrar' },
  };

  const hechos = PESTANAS.filter(({ id }) => marca[id].tono === 'listo').length;

  async function enviar() {
    if (!punto) return;
    setEnviando(true);
    try { await reenviar(ruta, punto); exito('Enviado para revisión'); } catch (reason) { error(reason); }
    setEnviando(false);
    alCambiar();
  }
  async function quitar() {
    if (!punto || !await preguntar({ titulo: 'Quitar punto de entrega', texto: `«${punto.nombre}» dejará de aparecer. Su historial se conserva.`, accion: 'Quitar', peligro: true })) return;
    try { await api(`${ruta}/puntos/${punto.id}`, { metodo: 'DELETE', cuerpo: { equipo: await equipoActual() } }); exito('Punto retirado'); ir('ubicacion', null); } catch (reason) { error(reason); }
    alCambiar();
  }

  return (
    <>
      <div>
      <div className="pestanas" role="tablist" aria-label="Datos del cliente">
        {PESTANAS.map(({ id, texto, icono }) => (
          <button key={id} type="button" role="tab" className={`pestana--${marca[id].tono}`} id={`pestana-${id}`} aria-selected={id === pestana.id} aria-controls="panel-cliente" onClick={() => ir(id)}>
            <i className={`pi ${marca[id].tono === 'listo' ? 'pi-check-circle' : marca[id].tono === 'observado' ? 'pi-exclamation-circle' : icono}`} role="img" aria-label={marca[id].texto} /> {texto}
          </button>
        ))}
      </div>
      <div className="avance-registro">
        <span>{hechos} de 3 apartados completados</span><strong>{Math.round((hechos / 3) * 100)}%</strong>
        <progress value={hechos} max={3} aria-label="Apartados completados" />
      </div>
      </div>

      {punto?.estado === 'OBSERVADO' && (
        <div className="correccion" role="alert">
          <p><strong>Observado:</strong> {punto.observacion}</p>
          <Button size="small" label="Ya lo corregí" loading={enviando} onClick={() => void enviar()} />
        </div>
      )}

      {(pestana.id === 'ubicacion' ? puntos.length > 0 : pestana.id === 'fotografias' && puntos.length > 1) && (
        <div className="puntos" role="group" aria-label="Punto de entrega">
          {(puntos.length > 1 || nuevo) && puntos.map(({ id, nombre }) => <button key={id} type="button" aria-pressed={id === punto?.id} onClick={() => ir(pestana.id, String(id))}>{nombre}</button>)}
          {nuevo && <button type="button" aria-pressed>Nuevo punto</button>}
          {!nuevo && pestana.id === 'ubicacion' && <Button text size="small" icon="pi pi-plus" label="Otro punto de entrega" onClick={() => ir('ubicacion', 'nuevo')} />}
          {!nuevo && puntos.length > 1 && <Button text size="small" severity="danger" icon="pi pi-trash" label="Quitar este punto" onClick={() => void quitar()} />}
        </div>
      )}

      <section id="panel-cliente" role="tabpanel" aria-labelledby={`pestana-${pestana.id}`}>
        <div className="bloque__cabecera"><h2>{pestana.titulo}</h2><span className={`marca marca--${marca[pestana.id].tono}`}>{marca[pestana.id].texto}</span></div>
        {pestana.id === 'ubicacion' && (
          <PanelUbicacion key={punto?.id ?? 'nuevo'} ruta={ruta} cliente={cliente} punto={punto} varios={nuevo || puntos.length > 1}
            alGuardar={(id) => { alCambiar(); ir('fotografias', String(id)); }} alContinuar={() => ir('fotografias')} />
        )}
        {pestana.id === 'fotografias' && <PanelFotos ruta={ruta} cliente={cliente} punto={punto} fotos={suyas} alCambiar={alCambiar} alContinuar={() => ir('contactos')} />}
        {pestana.id === 'contactos' && <PanelContactos ruta={ruta} cliente={cliente} contactos={contactos} puntos={puntos} alCambiar={alCambiar} />}
      </section>

      <div className="ficha__extra">
        <details className="plegado" open><summary><i className="pi pi-building" aria-hidden="true" />Datos de origen<small>Solo lectura</small></summary><DatosErp cliente={cliente} /></details>
        <details className="plegado" open><summary><i className="pi pi-history" aria-hidden="true" />Historial de cambios</summary><Historial ruta={ruta} version={version} /></details>
      </div>
    </>
  );
}
