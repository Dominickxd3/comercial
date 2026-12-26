import { useId } from 'react';

import { CampoLista } from '../formulario/CampoLista';

/** Lista de un filtro: se escribe en el mismo campo. Al borrar lo escrito vuelve a «todos» (la opción de valor ''). */
export function Elegir({ id, nombre, value, options, onChange }: { id?: string; nombre?: string; value: string; options: { value: string; label: string | null }[]; onChange: (value: string) => void }) {
  const propio = useId();
  return <CampoLista id={id ?? propio} nombre={nombre} value={value} opciones={options.map(({ value: valor, label }) => ({ value: valor, label: label ?? valor }))} onChange={onChange} />;
}
