import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button } from 'primereact/button';

import { api } from '../../../compartido/api/api';
import { equipoActual } from '../../../compartido/mapas/ubicacion';
import { useEquipoListo } from '../../../compartido/mapas/useEquipoListo';
import { useAvisos } from '../../../compartido/avisos/AvisosContext';
import { useSesion } from '../../acceso/contexto/SesionContext';
import { PanelContactos } from '../../contactos/componentes/PanelContactos';
import { PanelFotos } from '../../puntosEntrega/componentes/PanelFotos';
import { UbicacionCerrada } from '../../puntosEntrega/componentes/UbicacionCerrada';
import { PanelUbicacion } from '../../puntosEntrega/componentes/PanelUbicacion';
import { reenviar } from '../../puntosEntrega/servicios/puntos.service';
import type { Cliente, Contacto, Foto, Punto } from '../tipos/cliente';
import { APARTADOS, contactoCerrado, fotosCompletas, nombresDe, pedidosDe, puntosSinContacto, ubicacionCerrada } from '../utilidades/correccion';
import { Cerrado, FaltaFoto } from './Cerrado';
import { DatosErp } from './DatosErp';
import { Historial } from './Historial';

export const PESTANAS = [
  { id: 'ubicacion', texto: 'Ubicación', icono: 'pi-map-marker', titulo: 'Dirección de entrega' },
  { id: 'fotografias', texto: 'Fotografías', icono: 'pi-camera', titulo: 'Foto del cliente' },
  { id: 'contactos', texto: 'Contactos', icono: 'pi-user', titulo: 'Contacto comercial' },
] as const;
type Pestana = typeof PESTANAS[number]['id'];

interface Props { ruta: string; version: number; cliente: Cliente; puntos: Punto[]; fotos: Foto[]; contactos: Contacto[]; alCambiar: () => void }

/** Tres apartados que se guardan por separado. Sin foto, la ubicación queda en borrador y no se guardan los contactos. */
export function RegistroCliente({ ruta, version, cliente, puntos, fotos, contactos, alCambiar }: Props) {
  const { exito, error, preguntar } = useAvisos();
  const [parametros, setParametros] = useSearchParams();
  // Lo guardado se cierra solo para el vendedor; quien revisa puede corregir siempre
  const { usuario, puede } = useSesion();
  const vendedor = usuario?.rol === 'VENDEDOR';
  const pedido = parametros.get('punto');
  useEquipoListo();
  const [enviando, setEnviando] = useState(false);
  const nuevo = pedido === 'nuevo' && puntos.length > 0;
  const punto = nuevo ? null : puntos.find(({ id }) => String(id) === pedido) ?? puntos.find(({ estado }) => estado === 'OBSERVADO') ?? puntos.find(({ principal }) => principal) ?? puntos[0] ?? null;
  const pedidos = pedidosDe(punto);
  // Al llegar desde el aviso se abre directo lo que hay que corregir
  const pestana = PESTANAS.find(({ id }) => id === (parametros.get('editar') ?? pedidos[0])) ?? PESTANAS[0];
  const cerrada = vendedor && ubicacionCerrada(punto);
  // Lo que todavía no sube es suyo: se completa con el permiso de registrar
  const sinUbicacion = !punto || punto.latitude === null || Boolean(punto.porSubir);
  const puedeUbicar = puede(sinUbicacion ? 'UBI_CREAR' : 'UBI_CAMBIAR');
  const suyas = fotos.filter(({ puntoId }) => puntoId === (punto?.id ?? 0));
  const ir = (id: Pestana, otro: string | null = nuevo ? null : pedido) => setParametros({ editar: id, ...(otro && { punto: otro }) }, { replace: true });

  const corregir = { texto: 'Por corregir', tono: 'observado' };
  const marca = {
    ubicacion: !punto || punto.latitude === null ? { texto: 'Sin registrar', tono: 'sin-registrar' } : pedidos.includes('ubicacion') ? corregir
      : punto.estado === 'BORRADOR' ? { texto: 'Guardada, falta una foto', tono: 'listo' } : { texto: 'Registrada', tono: 'listo' },
    fotografias: pedidos.includes('fotografias') ? corregir : suyas.length ? { texto: suyas.length === 1 ? '1 foto' : `${suyas.length} fotos`, tono: 'listo' } : { texto: 'Sin registrar', tono: 'sin-registrar' },
    contactos: pedidos.includes('contactos') ? corregir : contactos.length ? { texto: 'Registrado', tono: 'listo' } : { texto: 'Sin registrar', tono: 'sin-registrar' },
  };

  const hechos = PESTANAS.filter(({ id }) => marca[id].tono === 'listo').length;

  async function enviar() {
    if (!punto) return;
    setEnviando(true);
    // Al terminar ya no hay nada pedido: se queda en el apartado que está viendo
    ir(pestana.id, String(punto.id));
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
      <div className="apartados">
      <div className="pestanas" role="tablist" aria-label="Datos del cliente">
        {PESTANAS.map(({ id, texto, icono }) => (
          <button key={id} type="button" role="tab" className={`pestana--${marca[id].tono}`} id={`pestana-${id}`} aria-selected={id === pestana.id} aria-controls="panel-cliente" onClick={() => ir(id)}>
            <i className={`pi ${marca[id].tono === 'listo' ? 'pi-check-circle' : marca[id].tono === 'observado' ? 'pi-exclamation-circle' : icono}`} aria-hidden="true" />
            <span><strong>{texto}</strong><small>{marca[id].texto}</small></span>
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
          <p><strong>Hay que corregir {nombresDe(pedidos)}:</strong> {punto.observacion}</p>
          <div className="correccion__botones">
            {APARTADOS.filter(({ id }) => pedidos.includes(id) && id !== pestana.id).map(({ id, texto }) => <Button key={id} size="small" severity="secondary" label={`Ir a ${texto}`} onClick={() => ir(id)} />)}
            <Button size="small" label="Ya lo corregí" loading={enviando} onClick={() => void enviar()} />
          </div>
        </div>
      )}

      {(pestana.id === 'ubicacion' ? puntos.length > 0 : pestana.id === 'fotografias' && puntos.length > 1) && (
        <div className="puntos" role="group" aria-label="Punto de entrega">
          {(puntos.length > 1 || nuevo) && puntos.map(({ id, nombre }) => <button key={id} type="button" aria-pressed={id === punto?.id} onClick={() => ir(pestana.id, String(id))}>{nombre}</button>)}
          {nuevo && <button type="button" aria-pressed>Nuevo punto</button>}
          {!nuevo && pestana.id === 'ubicacion' && puede('UBI_CREAR') && <Button text size="small" icon="pi pi-plus" label="Otro punto de entrega" onClick={() => ir('ubicacion', 'nuevo')} />}
          {!nuevo && puntos.length > 1 && !cerrada && puede('UBI_QUITAR') && <Button text size="small" severity="danger" icon="pi pi-trash" label="Quitar este punto" onClick={() => void quitar()} />}
        </div>
      )}

      <section id="panel-cliente" role="tabpanel" aria-labelledby={`pestana-${pestana.id}`}>
        <div className="bloque__cabecera"><h2>{pestana.titulo}</h2><span className={`marca marca--${marca[pestana.id].tono}`}>{marca[pestana.id].texto}</span></div>
        {pestana.id === 'ubicacion' && !cerrada && !puedeUbicar && sinUbicacion && <Cerrado>No tienes permiso para registrar la ubicación. Pídelo a un administrador.</Cerrado>}
        {pestana.id === 'ubicacion' && (cerrada || (!puedeUbicar && !sinUbicacion)) && <UbicacionCerrada key={punto!.id} motivo={cerrada ? undefined : 'No tienes permiso para cambiar la ubicación.'} cliente={cliente} punto={punto!} alContinuar={() => ir('fotografias')} />}
        {pestana.id === 'ubicacion' && !cerrada && puedeUbicar && (
          <PanelUbicacion key={punto?.id ?? 'nuevo'} ruta={ruta} cliente={cliente} punto={punto} varios={nuevo || puntos.length > 1} seCierra={vendedor}
            alGuardar={(id) => { alCambiar(); ir(pedidos.length ? pedidos.find((uno) => uno !== 'ubicacion') ?? 'ubicacion' : 'fotografias', String(id)); }} alContinuar={() => ir('fotografias')} />
        )}
        {pestana.id === 'fotografias' && <PanelFotos agrega={puede('FOTO_AGREGAR')} quita={puede('FOTO_QUITAR')} ruta={ruta} cliente={cliente} punto={punto} fotos={suyas} cerradas={vendedor && !pedidos.includes('fotografias')} completas={vendedor && fotosCompletas(punto, puntos, suyas.length, contactos)} alCambiar={alCambiar} alContinuar={() => ir(marca.ubicacion.tono === 'listo' ? 'contactos' : 'ubicacion')} />}
        {pestana.id === 'contactos' && fotos.length === 0 && contactos.length === 0 && <FaltaFoto que="pueden guardar los contactos" alIr={() => ir('fotografias')} />}
        {pestana.id === 'contactos' && (fotos.length > 0 || contactos.length > 0) && <PanelContactos agrega={puede('CONT_CREAR')} cambia={puede('CONT_CAMBIAR')} quita={puede('CONT_QUITAR')} ruta={ruta} cliente={cliente} contactos={contactos} puntos={puntos} cerrado={(contacto) => vendedor && contactoCerrado(contacto, puntos)} destinos={fotos.length === 0 ? [] : vendedor ? puntosSinContacto(puntos, contactos) : null} alCambiar={alCambiar} />}
      </section>

      <div className="ficha__extra">
        <details className="plegado" open><summary><i className="pi pi-building" aria-hidden="true" />Datos de origen<small>Solo lectura</small></summary><DatosErp cliente={cliente} /></details>
        {puede('HISTORIAL') && <details className="plegado" open><summary><i className="pi pi-history" aria-hidden="true" />Historial de cambios</summary><Historial ruta={ruta} version={version} /></details>}
      </div>
    </>
  );
}
