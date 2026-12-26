import type { SinPunto } from '../../../compartido/mapas/ubicacion';

/** Cómo activar la ubicación, según lo que la impidió. */
export function AyudaUbicacion({ motivo }: { motivo: SinPunto['motivo'] }) {
  const bloqueada = motivo === 'BLOQUEADA';
  return (
    <div className="ingreso__ubicacion" role="alert">
      <strong><i className="pi pi-map-marker" aria-hidden="true" /> {bloqueada || motivo === 'SIN_ACEPTAR' ? 'Falta permitir la ubicación' : 'No se pudo obtener tu ubicación'}</strong>
      {motivo === 'SIN_ACEPTAR' && <p>Sin ella no se puede ingresar. Presiona «Intentar de nuevo» y elige «Permitir» cuando el navegador lo pregunte.</p>}
      {bloqueada && (
        <>
          <p>Este navegador la tiene bloqueada para GP Comercial:</p>
          <ol>
            <li>Toca el ícono que está a la izquierda de la dirección de la página.</li>
            <li>En «Permisos» o «Configuración del sitio», cambia Ubicación a «Permitir».</li>
            <li>Recarga la página e ingresa otra vez.</li>
          </ol>
          <p>En iPhone: Ajustes › Privacidad › Localización › Safari.</p>
        </>
      )}
      {(motivo === 'TIEMPO' || motivo === 'NO_DISPONIBLE') && (
        <p>{window.isSecureContext ? 'Activa la ubicación (GPS) del celular o de Windows, acércate a una ventana e intenta de nuevo.' : 'La ubicación solo funciona con una dirección segura (https). Avisa a Sistemas.'}</p>
      )}
    </div>
  );
}
