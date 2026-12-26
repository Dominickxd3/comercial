import { CampoLista } from '../../../compartido/formulario/CampoLista';
import { DIAS, escribirHorario, type Horario, horaEscrita, horas, leerHorario, SIN_HORARIO } from '../utilidades/horario';

/** Días y horas en que se puede visitar al cliente. Se elige tocando; se guarda como una frase. */
export function CampoHorario({ value, falta, onChange }: { value: string; falta?: string; onChange: (texto: string) => void }) {
  const horario = leerHorario(value);
  const cambiar = (cambio: Partial<Horario>) => onChange(escribirHorario({ ...(horario ?? SIN_HORARIO), ...cambio }));
  const cabecera = <legend>Horario de visita</legend>;

  if (!horario) {
    return (
      <fieldset className="horario">{cabecera}
        <p className="horario__resumen"><i className="pi pi-clock" aria-hidden="true" /><span>{value}</span><button type="button" onClick={() => onChange('')}>Volver a elegir</button></p>
      </fieldset>
    );
  }
  const { dias, desde, hasta } = horario;
  return (
    <fieldset className={`horario ${falta ? 'campo--falta' : ''}`}>{cabecera}
      <div className="horario__dias" role="group" aria-label="Días">
        {DIAS.map((dia, i) => (
          <button key={dia} type="button" aria-label={dia} aria-pressed={dias.includes(i)}
            onClick={() => cambiar({ dias: dias.includes(i) ? dias.filter((otro) => otro !== i) : [...dias, i].sort((a, b) => a - b) })}>{dia.slice(0, 3)}</button>
        ))}
      </div>
      <div className="horario__horas">
        <div className="campo"><label htmlFor="p-desde">Desde</label>
          <CampoLista id="p-desde" reloj vaciable value={desde} opciones={horas('', desde)} libre={horaEscrita} empezarEn="06:00" guia="Escribe o elige la hora" onChange={(hora) => cambiar({ desde: hora })} /></div>
        <div className="campo"><label htmlFor="p-hasta">Hasta</label>
          <CampoLista id="p-hasta" reloj vaciable value={hasta} opciones={horas(desde, hasta)} libre={(texto) => horaEscrita(texto, desde)} empezarEn={desde ? undefined : '12:00'} guia="Escribe o elige la hora" onChange={(hora) => cambiar({ hasta: hora })} /></div>
      </div>
      {value && <p className="horario__resumen" role="status"><i className="pi pi-clock" aria-hidden="true" /><span>{value}</span><button type="button" onClick={() => onChange('')}>Quitar</button></p>}
      {falta && <small className="campo__falta" role="alert"><i className="pi pi-exclamation-circle" aria-hidden="true" /> {falta}</small>}
    </fieldset>
  );
}
