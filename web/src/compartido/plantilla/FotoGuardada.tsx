import { type MouseEvent, useState } from 'react';
import { Image } from 'primereact/image';

/** Ampliada, la foto se cierra con la X o con Esc: tocar fuera no la cierra. */
const MASCARA = { mask: { onClickCapture: (event: MouseEvent) => { if (!(event.target as Element).closest('button')) event.stopPropagation(); } } };

/** Una foto registrada, que se amplía al tocarla. Si su archivo no está, lo dice en vez de mostrar una imagen rota. */
export function FotoGuardada({ src, alt, className }: { src: string; alt: string; className?: string }) {
  const [rota, setRota] = useState<string | null>(null);
  if (rota === src) return <div className="foto-falta" role="img" aria-label={`${alt}: foto no disponible`}><i className="pi pi-image" aria-hidden="true" /><small>Foto no disponible</small></div>;
  return <Image src={src} alt={alt} className={className} preview pt={MASCARA} loading="lazy" onError={() => setRota(src)} />;
}
