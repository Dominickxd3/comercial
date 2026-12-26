import { useRef, useState } from 'react';
import { Button } from 'primereact/button';
import { Calendar } from 'primereact/calendar';

interface Rango { desde: string; hasta: string }
interface Props { value: Rango; atajos: { texto: string; rango: Rango }[]; onChange: (rango: Rango) => void }

const aFecha = (dia: string): Date => new Date(`${dia}T00:00:00`);
const aDia = (fecha: Date): string => [fecha.getFullYear(), fecha.getMonth() + 1, fecha.getDate()].map((parte) => String(parte).padStart(2, '0')).join('-');

/** Un calendario para elegir desde y hasta: se toca el primer día y luego el último. */
export function CampoPeriodo({ value, atajos, onChange }: Props) {
  const calendario = useRef<Calendar>(null);
  const primero = useRef<Date | null>(null);
  const [aMedias, setAMedias] = useState<Date | null>(null);
  const marcar = (fecha: Date | null) => { primero.current = fecha; setAMedias(fecha); };
  const elegir = (rango: Rango) => { marcar(null); onChange(rango); };

  return (
    <Calendar ref={calendario} className="periodo" panelClassName="periodo__panel" selectionMode="range" locale="es" dateFormat="dd/mm/yy" readOnlyInput showIcon hideOnRangeSelection
      inputId="periodo" ariaLabel="Período" maxDate={new Date()} value={aMedias ? [aMedias, null] : [aFecha(value.desde), aFecha(value.hasta)]}
      onChange={({ value: fechas }) => { const [desde, hasta] = Array.isArray(fechas) ? fechas : []; if (desde && hasta) elegir({ desde: aDia(desde), hasta: aDia(hasta) }); else marcar(desde ?? null); }}
      // Si solo tocó un día y cerró, es ese día
      onHide={() => { if (primero.current) elegir({ desde: aDia(primero.current), hasta: aDia(primero.current) }); }}
      footerTemplate={() => (
        <div className="periodo__atajos">
          {atajos.map(({ texto, rango }) => <Button key={texto} type="button" size="small" severity="secondary" label={texto} onClick={() => { elegir(rango); calendario.current?.hide(); }} />)}
        </div>
      )} />
  );
}
