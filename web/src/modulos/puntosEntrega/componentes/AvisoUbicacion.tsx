import { Button } from 'primereact/button';

import type { Evaluacion } from '../../cartera/tipos/cliente';

interface Props {
  evaluacion: Evaluacion; aceptada: boolean;
  /** Dirección que Google da donde está el marcador. */
  cercana: string | null;
  alVolver: (() => void) | null; alUsarCercana: () => void; alAceptar: () => void;
}

/** El marcador no corresponde a la dirección: hay que corregir uno de los dos o decir que está bien. */
export function AvisoUbicacion({ evaluacion, aceptada, cercana, alVolver, alUsarCercana, alAceptar }: Props) {
  return (
    <div className="aviso-ubicacion" role="alert">
      <strong><i className="pi pi-exclamation-triangle" aria-hidden="true" /> {aceptada ? 'Confirmaste el marcador con esta diferencia' : 'El marcador no corresponde a la dirección'}</strong>
      <ul>{evaluacion.motivos.map((motivo) => <li key={motivo}>{motivo}</li>)}</ul>
      {aceptada && <p>Quien revise el cliente verá este aviso.</p>}
      <div className="aviso-ubicacion__acciones">
        {!aceptada && <Button type="button" size="small" label="El marcador está bien" onClick={alAceptar} />}
        {alVolver && <Button type="button" size="small" severity="secondary" label="Volver a la dirección buscada" onClick={alVolver} />}
        {cercana && <Button type="button" size="small" severity="secondary" label="Usar la dirección del marcador" onClick={alUsarCercana} />}
      </div>
      {cercana && <small>En el marcador: {cercana}</small>}
    </div>
  );
}
