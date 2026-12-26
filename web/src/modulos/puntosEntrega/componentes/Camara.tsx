import { useEffect, useRef, useState } from 'react';
import { Button } from 'primereact/button';
import { Message } from 'primereact/message';

import { VentanaFlotante } from '../../../compartido/plantilla/VentanaFlotante';
import { motivoCamara } from '../utilidades/camara';
import { FOTO_VACIA, lienzoVacio } from '../utilidades/foto-vacia';

interface Toma { archivo: File; url: string }

/** La cámara de la computadora dentro de la página: se toma la foto, se mira y se usa o se repite. */
export function Camara({ titulo, alCerrar, alUsar }: { titulo: string; alCerrar: () => void; alUsar: (archivo: File) => void }) {
  const [imagen, setImagen] = useState<MediaStream | null>(null);
  const [camaras, setCamaras] = useState<string[]>([]);
  const [elegida, setElegida] = useState<string | null>(null);
  const [toma, setToma] = useState<Toma | null>(null);
  const [falla, setFalla] = useState<string | null>(null);
  /** Ya se ve algo: antes de eso no hay nada que fotografiar. */
  const [lista, setLista] = useState(false);
  const [intento, setIntento] = useState(0);
  const video = useRef<HTMLVideoElement | null>(null);

  // Al cerrar o cambiar de cámara se apaga la anterior: la luz no queda encendida
  useEffect(() => {
    let vigente = true;
    let abierta: MediaStream | null = null;
    const apagar = () => abierta?.getTracks().forEach((pista) => pista.stop());
    void (async () => {
      try {
        abierta = await navigator.mediaDevices.getUserMedia({ audio: false, video: { width: { ideal: 1920 }, height: { ideal: 1080 }, ...(elegida ? { deviceId: { exact: elegida } } : { facingMode: 'environment' }) } });
        if (!vigente) { apagar(); return; }
        // Si se desconecta mientras está abierta, se dice en vez de dejar la imagen congelada
        abierta.getVideoTracks()[0]?.addEventListener('ended', () => { if (vigente) setFalla('La cámara se desconectó. Revísala y vuelve a intentarlo.'); });
        setImagen(abierta);
        const equipos = await navigator.mediaDevices.enumerateDevices();
        if (vigente) setCamaras(equipos.filter(({ kind }) => kind === 'videoinput').map(({ deviceId }) => deviceId));
      } catch (reason) { if (vigente) setFalla(motivoCamara(reason instanceof Error ? reason.name : '')); }
    })();
    return () => { vigente = false; apagar(); setImagen(null); };
  }, [elegida, intento]);
  useEffect(() => () => { if (toma) URL.revokeObjectURL(toma.url); }, [toma]);

  useEffect(() => {
    const vista = video.current;
    if (!vista || !imagen) return;
    vista.srcObject = imagen;
    // Algunos navegadores no arrancan solos con `autoPlay` al cambiar de cámara
    vista.play().catch(() => undefined);
    return () => { vista.srcObject = null; setLista(false); };
  }, [imagen]);

  function tomar() {
    const origen = video.current;
    if (!origen?.videoWidth) return;
    const lienzo = document.createElement('canvas');
    lienzo.width = origen.videoWidth;
    lienzo.height = origen.videoHeight;
    lienzo.getContext('2d')!.drawImage(origen, 0, 0);
    if (lienzoVacio(lienzo)) { setFalla(FOTO_VACIA); return; }
    lienzo.toBlob((foto) => {
      if (!foto) { setFalla(motivoCamara('')); return; }
      setToma({ archivo: new File([foto], 'camara.jpg', { type: 'image/jpeg' }), url: URL.createObjectURL(foto) });
    }, 'image/jpeg', 0.92);
  }
  const otra = () => setElegida(camaras[(camaras.indexOf(imagen?.getVideoTracks()[0]?.getSettings().deviceId ?? '') + 1) % camaras.length] ?? null);
  const reintentar = () => { setFalla(null); setElegida(null); setIntento((antes) => antes + 1); };

  return (
    <VentanaFlotante titulo={<strong>{titulo}</strong>} alCerrar={alCerrar}>
      <div className="camara">
        {falla ? <Message severity="warn" text={falla} /> : (
          <div className="camara__vista">
            <video ref={video} onLoadedData={() => setLista(true)} autoPlay muted playsInline hidden={toma !== null} aria-label="Vista de la cámara" />
            {toma && <img src={toma.url} alt="Foto tomada" />}
            {!lista && !toma && <p role="status"><i className="pi pi-spin pi-spinner" aria-hidden="true" /> Abriendo la cámara… Si el navegador pregunta, permítela.</p>}
          </div>
        )}
        <div className="camara__acciones">
          {falla ? <Button type="button" severity="secondary" icon="pi pi-refresh" label="Volver a intentar" onClick={reintentar} />
            : toma ? <><Button type="button" severity="secondary" icon="pi pi-refresh" label="Repetir" onClick={() => { setToma(null); void video.current?.play().catch(() => undefined); }} /><Button type="button" icon="pi pi-check" label="Usar foto" onClick={() => alUsar(toma.archivo)} /></>
              : <>{camaras.length > 1 && <Button type="button" severity="secondary" icon="pi pi-sync" label="Cambiar cámara" disabled={!imagen} onClick={otra} />}<Button type="button" icon="pi pi-camera" label="Tomar foto" disabled={!lista} onClick={tomar} /></>}
        </div>
      </div>
    </VentanaFlotante>
  );
}
