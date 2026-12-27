import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useBlocker } from 'react-router-dom';
import { Button } from 'primereact/button';
import { InputText } from 'primereact/inputtext';
import { InputTextarea } from 'primereact/inputtextarea';
import { Message } from 'primereact/message';

import { escribir, limpiar } from '../../../compartido/formulario/escribir';
import { fijarBorrador, leerBorrador } from '../../../compartido/formulario/borrador';
import { Campo } from '../../../compartido/formulario/Campo';
import { irAlPrimero } from '../../../compartido/formulario/faltantes';
import { useAvisos } from '../../../compartido/avisos/AvisosContext';
import { obtenerPunto } from '../../../compartido/mapas/ubicacion';
import { useSesion } from '../../acceso/contexto/SesionContext';
import type { Cliente, Punto } from '../../cartera/tipos/cliente';
import { useSinConexion } from '../../sinConexion/contexto/SinConexionContext';
import { useEvaluacion } from '../hooks/useEvaluacion';
import type { PlaceResult } from '../servicios/lugares.service';
import { type DatosPunto, datosDe, direccionErp, guardarUbicacion } from '../servicios/puntos.service';
import { baseDe, direccionAlMover, direccionDe } from '../utilidades/direccion-al-mover';
import { faltaPunto } from '../utilidades/falta-punto';
import { lugarOficial } from '../utilidades/lugares-peru';
import { AvisoUbicacion } from './AvisoUbicacion';
import { Buscador } from './Buscador';
import { CampoHorario } from './CampoHorario';
import { CampoLugar } from './CampoLugar';
import { type Coordenadas, MapaPunto } from './MapaPunto';

const exacto = ({ latitude, longitude }: Coordenadas): Coordenadas => ({ latitude: Number(latitude.toFixed(6)), longitude: Number(longitude.toFixed(6)) });

interface Props {
  ruta: string; cliente: Cliente; punto: Punto | null; varios: boolean;
  /** Dentro de la ficha de revisión: mapa listo para mover; los demás datos aparecen al cambiar algo. */
  compacto?: boolean;
  /** Al guardar, quien registra ya no podrá cambiarla. */
  seCierra?: boolean;
  alGuardar: (puntoId: number) => void; alContinuar?: () => void; alDescartar?: () => void;
}

/** Dirección y marcador de un punto de entrega. Se guarda por separado de las fotos y los contactos. */
export function PanelUbicacion({ ruta, cliente, punto, varios, compacto = false, seCierra = false, alGuardar, alContinuar, alDescartar }: Props) {
  const { exito, preguntar, error: mostrarError } = useAvisos();
  const { usuario } = useSesion();
  const { conectado } = useSinConexion();
  const erp = direccionErp(cliente);
  // Lo escrito sigue ahí si la página se recarga, salvo que otra persona haya guardado mientras tanto
  const clave = `${usuario?.cuenta}.ubicacion.${cliente.id}.${punto?.id ?? 'nuevo'}`;
  const [recuperado] = useState(() => { const antes = leerBorrador<{ version: string; datos: DatosPunto }>(clave); return antes?.version === (punto?.version ?? '') ? antes.datos : null; });
  const [datos, setDatos] = useState<DatosPunto>(() => recuperado ?? datosDe(punto, cliente, !varios));
  // De dónde partió el marcador: al moverlo lejos cambia la dirección y al volver se recupera
  const [base, setBase] = useState(() => baseDe(datos));
  const [localizado, setLocalizado] = useState<string | null>(null);
  const [tocado, setTocado] = useState(recuperado !== null);
  const [guardado, setGuardado] = useState<number | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ubicando, setUbicando] = useState(false);
  const [centrado, setCentrado] = useState(0);
  // Solo a quien está buscando en Google se le consulta, al mover, qué calle hay ahí: cada consulta gasta cuota
  const [buscado, setBuscado] = useState(false);
  const [revisado, setRevisado] = useState(false);
  const [quitadas, setQuitadas] = useState(0);
  // Se guarda contra la versión que la persona tenía a la vista: así se detecta si otra guardó mientras tanto
  const version = useRef(punto?.version ?? '');
  const cambiar = (cambio: Partial<DatosPunto>) => { setTocado(true); setDatos((antes) => ({ ...antes, ...cambio })); };
  const { resultado, cercana, comprobando, alMover, olvidar, recordar } = useEvaluacion(ruta, datos, (marcador, lugar) =>
    setDatos((antes) => ({ ...antes, marcador, ...direccionAlMover(base, antes, marcador?.direccion ? limpiar('direccion', marcador.direccion) : null, lugar) })));
  const diferente = resultado?.estado === 'REVISAR' ? resultado : null;
  const { google } = datos;
  const cambiada = !base.fija && base.direccion !== '' && datos.direccion !== base.direccion;
  const nombreLugar = cambiada ? null : localizado;
  const deGoogle = google ?? (cambiada ? base.google : null);
  const ajustado = deGoogle && datos.punto && (deGoogle.latitude !== datos.punto.latitude || deGoogle.longitude !== datos.punto.longitude);

  useEffect(() => {
    if (tocado || !punto || punto.version === version.current) return;
    version.current = punto.version;
    const nuevos = datosDe(punto, cliente, !varios);
    setDatos(nuevos);
    setBase(baseDe(nuevos));
  }, [tocado, punto, cliente, varios]);

  // Avisa antes de perder lo escrito, también al cambiar de pestaña o cerrar la ventana
  const sinGuardar = tocado && guardado === null;
  useEffect(() => { fijarBorrador(clave, sinGuardar ? { version: version.current, datos } : null); }, [clave, sinGuardar, datos]);
  const bloqueo = useBlocker(sinGuardar);
  useEffect(() => { if (guardado !== null) alGuardar(guardado); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [guardado]);
  useEffect(() => {
    if (bloqueo.state !== 'blocked') return;
    void preguntar({ titulo: '¿Salir sin guardar?', texto: 'Se perderá lo que cambiaste en la ubicación.', accion: 'Salir sin guardar', peligro: true })
      .then((salir) => { if (salir) { fijarBorrador(clave, null); bloqueo.proceed(); } else bloqueo.reset(); });
  }, [bloqueo, preguntar, clave]);
  useEffect(() => {
    if (!sinGuardar) return;
    const alCerrar = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', alCerrar);
    return () => window.removeEventListener('beforeunload', alCerrar);
  }, [sinGuardar]);

  function elegir({ id, name, address, latitude, longitude, lugar }: PlaceResult) {
    const encontrado = exacto({ latitude, longitude });
    const direccion = limpiar('direccion', address || name).slice(0, 250);
    const oficial = lugarOficial(lugar);
    olvidar();
    recordar(encontrado, { direccion, lugar: oficial });
    setLocalizado(name);
    setBuscado(true);
    const deBusqueda = { punto: encontrado, google: { ...encontrado, placeId: id }, direccion, ...oficial };
    setBase(baseDe({ ...datos, ...deBusqueda }));
    cambiar({ ...deBusqueda, marcador: { direccion, distrito: oficial.distrito }, diferenciaAceptada: false });
  }
  /** Vuelve a dejar el lugar como en `base`; la referencia, el horario y las observaciones no se tocan. */
  function dejarLugar({ direccion, departamento, provincia, distrito, punto: lugar, google: deGoogle, marcador, diferenciaAceptada }: DatosPunto) {
    olvidar();
    setBuscado(false);
    setLocalizado(null);
    setError(null);
    const nuevos = { ...datos, direccion, departamento, provincia, distrito, punto: lugar, google: deGoogle, marcador, diferenciaAceptada };
    setDatos(nuevos);
    setBase(baseDe(nuevos));
    setTocado(JSON.stringify(nuevos) !== JSON.stringify(datosDe(punto, cliente, !varios)));
  }
  function quitar() {
    dejarLugar({ ...datosDe(null, cliente, !varios), direccion: erp });
    setQuitadas((antes) => antes + 1);
  }
  /** Se marca en rojo desde el primer intento de guardar, y cada aviso se va al completar su campo. */
  const faltan = revisado ? faltaPunto(datos) : {};
  const cuantos = Object.keys(faltan).length;
  const aviso = error ?? (cuantos === 0 ? null : cuantos === 1 ? 'Falta completar un dato: está marcado en rojo.' : `Faltan completar ${cuantos} datos: están marcados en rojo.`);
  const guardada = punto !== null && punto.latitude !== null;

  function mover(lugar: Coordenadas) {
    cambiar({ punto: lugar, marcador: null, diferenciaAceptada: false });
    // Sin búsqueda no se gasta en preguntar qué calle hay ahí: la dirección se escribe o se conserva
    if (buscado) alMover(lugar); else olvidar();
  }

  async function usarMiLugar() {
    setUbicando(true);
    const lugar = await obtenerPunto({ preguntar: true, esperaMs: 15_000 });
    setUbicando(false);
    if ('motivo' in lugar) { setError(lugar.motivo === 'BLOQUEADA' ? 'El navegador tiene bloqueada la ubicación. Permítela para este sitio.' : 'No se pudo obtener tu ubicación. Sal a un lugar abierto e intenta de nuevo.'); setTocado(true); return; }
    setError(null);
    setBuscado(false);
    cambiar({ punto: exacto(lugar), google: null, marcador: null, diferenciaAceptada: false });
  }

  async function guardar(event: FormEvent) {
    event.preventDefault();
    if (guardando || comprobando) return;
    if (Object.keys(faltaPunto(datos)).length > 0) {
      setRevisado(true);
      setError(null);
      irAlPrimero(event.currentTarget as HTMLFormElement);
      return;
    }
    if (!tocado) { alContinuar?.(); return; }
    if (diferente && !datos.diferenciaAceptada) { setError('Revisa el aviso: el marcador no corresponde a la dirección.'); return; }
    setError(null);
    setGuardando(true);
    try {
      const { id, enCola } = await guardarUbicacion(usuario!.cuenta, ruta, cliente, punto && { id: punto.id, version: version.current }, datos);
      exito(enCola ? 'Guardado en este equipo. Se subirá al volver la conexión' : 'Ubicación guardada');
      setGuardado(id);
    } catch (reason) {
      mostrarError(reason);
      setGuardando(false);
    }
  }

  return (
    <form className={`ubicacion ${compacto ? 'ubicacion--compacta' : ''}`} noValidate onSubmit={(event) => void guardar(event)}>
      <div className="ubicacion__buscar">
        {erp && !(compacto && punto) && <p className="ubicacion__erp"><small>Dirección referencial</small>{erp}</p>}
        {conectado ? (
          <>
            <Buscador key={quitadas} inicial={datos.punto || quitadas ? '' : erp} enfocar={quitadas > 0} alElegir={elegir} />
            {!datos.punto && !compacto && <Button type="button" text size="small" className="ubicacion__aqui" icon="pi pi-map-marker" label="Estoy en el local: usar mi ubicación" loading={ubicando} onClick={() => void usarMiLugar()} />}
          </>
        ) : (
          <div className="ubicacion__sinred">
            <Button type="button" severity="secondary" icon="pi pi-map-marker" label="Usar mi ubicación actual" loading={ubicando} onClick={() => void usarMiLugar()} />
            <small>Sin internet no se puede buscar en Google. Ponte en la puerta del local y usa el GPS de este equipo.</small>
          </div>
        )}
        {datos.punto && (
          <div className={`ubicacion__lugar ${punto?.latitude != null && !punto.porSubir && !tocado ? 'ubicacion__lugar--guardada' : ''}`} role="status">
            <i className="pi pi-map-marker" aria-hidden="true" />
            <div>
              <strong>{nombreLugar ?? ([datos.direccion, datos.distrito && !datos.direccion.includes(datos.distrito) && datos.distrito].filter(Boolean).join(', ') || datos.nombre)}</strong>
              <em>{comprobando ? 'Buscando la dirección del marcador…' : ajustado ? 'Punto ajustado a mano' : google ? 'Ubicación localizada' : 'Punto marcado'}{!comprobando && (tocado ? ' · Sin guardar' : punto?.porSubir ? ' · Por subir' : ' · Guardada')}</em>
              {cercana && !cambiada && !diferente && <em>Más cerca del marcador: {cercana.direccion}</em>}
              <span>
                <button type="button" onClick={() => setCentrado((valor) => valor + 1)}>Centrar ubicación</button>
                {guardada && tocado && <button type="button" onClick={() => dejarLugar(datosDe(punto, cliente, !varios))}>Volver a la guardada</button>}
                {cambiada && !comprobando && <button type="button" onClick={() => { setBase({ ...base, fija: true }); cambiar({ ...direccionDe(base), diferenciaAceptada: false }); }}>Conservar la dirección anterior</button>}
                {ajustado && !diferente && <button type="button" onClick={() => mover({ latitude: deGoogle.latitude, longitude: deGoogle.longitude })}>Volver al punto de Google</button>}
              </span>
            </div>
            <button type="button" className="ubicacion__quitar" aria-label="Quitar esta ubicación" title="Quitar esta ubicación" onClick={quitar}><i className="pi pi-times" aria-hidden="true" /></button>
          </div>
        )}
        {!datos.punto && guardada && (
          <div className="ubicacion__lugar" role="status"><i className="pi pi-info-circle" aria-hidden="true" />
            <div><strong>Quitaste la ubicación</strong><em>Busca otra o toca el mapa para poder guardar.</em><span><button type="button" onClick={() => dejarLugar(datosDe(punto, cliente, !varios))}>Volver a la guardada</button></span></div>
          </div>
        )}
        {diferente && (
          <AvisoUbicacion evaluacion={diferente} aceptada={datos.diferenciaAceptada} cercana={cercana?.direccion ?? null}
            alVolver={ajustado && google ? () => { olvidar(); cambiar({ punto: { latitude: google.latitude, longitude: google.longitude }, marcador: null, diferenciaAceptada: false }); } : null}
            alUsarCercana={() => {
              if (!cercana) return;
              const delMarcador = { direccion: cercana.direccion, ...cercana.lugar, google: null };
              setBase(baseDe({ ...datos, ...delMarcador }));
              cambiar({ ...delMarcador, diferenciaAceptada: false });
            }}
            alAceptar={() => cambiar({ diferenciaAceptada: true })} />
        )}
      </div>

      <div className="ubicacion__mapa">
        <MapaPunto cliente={cliente} punto={datos.punto} centro={cliente.latitudErp !== null && cliente.longitudErp !== null ? { latitude: cliente.latitudErp, longitude: cliente.longitudErp } : null}
          centrado={centrado} alMover={mover} />
        <p className={`ubicacion__ayuda ${faltan.punto ? 'campo--falta' : ''}`} role={faltan.punto ? 'alert' : undefined}>{faltan.punto ?? (datos.punto ? 'Arrastra el ícono o toca el mapa para moverlo.' : 'Toca el mapa en el lugar exacto, pulsa «Estoy en el local» o busca la dirección.')}</p>
      </div>

      {(!compacto || tocado) && <div className="ubicacion__datos">
        {(varios || datos.nombre !== 'Local') && (
          <Campo id="p-nombre" nombre="Nombre del punto" falta={faltan.nombre}>
            <InputText id="p-nombre" value={datos.nombre} {...escribir('texto', (nombre) => cambiar({ nombre }))} maxLength={100} required placeholder="Ejemplo: Puesto 45" autoComplete="off" /></Campo>
        )}
        <Campo id="p-direccion" nombre="Dirección" falta={faltan.direccion}>
          <InputTextarea id="p-direccion" value={datos.direccion} rows={2} autoResize maxLength={250} required
            {...escribir('direccion', (direccion) => { setBase((antes) => ({ ...antes, fija: true })); cambiar({ direccion: direccion.replace(/\n/g, ' '), diferenciaAceptada: false }); })} /></Campo>
        <CampoLugar faltan={faltan} value={{ departamento: datos.departamento, provincia: datos.provincia, distrito: datos.distrito }} onChange={(lugar) => { setBase((antes) => ({ ...antes, fija: true })); cambiar({ ...lugar, diferenciaAceptada: false }); }} />
        <Campo id="p-referencia" nombre="Referencia" falta={faltan.referencia}>
          <InputText id="p-referencia" value={datos.referencia} {...escribir('texto', (referencia) => cambiar({ referencia }))} maxLength={500} placeholder="Puesto, puerta de ingreso o referencia comercial" autoComplete="off" /></Campo>
      </div>}
      {(!compacto || tocado) && <div className="ubicacion__extra">
        <CampoHorario value={datos.horario} falta={faltan.horario} onChange={(horario) => cambiar({ horario })} />
        <div className="campo"><label htmlFor="p-notas">Observaciones <small>(opcional)</small></label>
          <InputTextarea id="p-notas" value={datos.notas} rows={3} autoResize maxLength={500} {...escribir('texto', (notas) => cambiar({ notas }))}
            placeholder="Ejemplo: llamar antes de llegar y preguntar por el encargado" />
          {datos.notas.length > 400 && <small>{500 - datos.notas.length} caracteres disponibles</small>}</div>
      </div>}

      {(!compacto || tocado) && <footer className="panel__pie">
        {aviso && <Message severity="error" text={aviso} />}
        <p>{tocado && alDescartar && <Button type="button" text label="Descartar" disabled={guardando} onClick={alDescartar} />}{tocado ? seCierra ? 'Revísala bien: al guardar ya no podrás cambiarla, salvo que te pidan una corrección. Se registran tu usuario, la hora y la ubicación de este equipo.' : 'Al guardar se registran tu usuario, la hora y la ubicación de este equipo.' : ''}</p>
        <Button type="submit" label={guardando ? 'Guardando…' : comprobando ? 'Comprobando…' : compacto ? 'Guardar ubicación' : tocado ? 'Guardar y continuar' : 'Continuar'} icon={compacto ? undefined : 'pi pi-arrow-right'} iconPos="right" loading={guardando || comprobando} />
      </footer>}
    </form>
  );
}
