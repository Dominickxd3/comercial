export const DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'] as const;
/** `dias`: 0 es lunes. Horas «HH:MM» de 24 horas; '' = sin indicar. */
export interface Horario { dias: number[]; desde: string; hasta: string }
export const SIN_HORARIO: Horario = { dias: [], desde: '', hasta: '' };

/** «06:30» → «6:30 a. m.» */
export function hora12(hora: string): string {
  const [h, m] = hora.split(':').map(Number) as [number, number];
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'a. m.' : 'p. m.'}`;
}
type Hora = { value: string; label: string; otros?: string };
/** Cada media hora, más `propia`: la que alguien escribió. `otros` deja escribir «6pm», «6 pm» o «18:00». Con `despuesDe`, empieza en la hora siguiente. */
export function horas(despuesDe = '', propia = ''): { value: string; label: string; otros: string }[] {
  const todas = Array.from({ length: 48 }, (_, i) => {
    const h = Math.floor(i / 2);
    const value = `${String(h).padStart(2, '0')}:${i % 2 ? '30' : '00'}`;
    const parte = h < 12 ? 'am' : 'pm';
    return { value, label: hora12(value), otros: `${h % 12 || 12} ${parte} ${h % 12 || 12}${parte} ${value}` };
  });
  if (propia && !todas.some(({ value }) => value === propia)) todas.push({ value: propia, label: hora12(propia), otros: propia });
  todas.sort((a, b) => a.value.localeCompare(b.value));
  const corte = despuesDe ? todas.findIndex(({ value }) => value > despuesDe) : 0;
  return corte > 0 ? [...todas.slice(corte), ...todas.slice(0, corte)] : todas;
}

/** Cualquier hora escrita a mano: «4:22», «422», «16:22», «4.22 pm», «4 pm». Si puede ser de la mañana o de la tarde, ofrece las dos. */
export function horaEscrita(texto: string, despuesDe = ''): Hora[] {
  const partes = /^(\d{1,2})(?:\s*[:.h]?\s*(\d{2}))?\s*(?:([ap])\.?\s*m?\.?)?$/.exec(texto.trim().toLowerCase());
  if (!partes) return [];
  const h = Number(partes[1]);
  const m = Number(partes[2] ?? 0);
  if (h > 23 || m > 59 || (partes[3] && (h === 0 || h > 12))) return [];
  const de = (hora: number): Hora => { const value = `${String(hora).padStart(2, '0')}:${String(m).padStart(2, '0')}`; return { value, label: hora12(value) }; };
  if (h === 0 || h > 12) return [de(h)];
  const manana = de(h % 12);
  const tarde = de((h % 12) + 12);
  if (partes[3]) return [partes[3] === 'a' ? manana : tarde];
  // Primero la más probable: la que sigue a la apertura; las 12, del mediodía
  return h === 12 || (despuesDe && manana.value <= despuesDe && tarde.value > despuesDe) ? [tarde, manana] : [manana, tarde];
}

function textoDias(dias: number[]): string {
  if (dias.length === 7) return 'todos los días';
  const seguidos = dias.length > 2 && dias.every((dia, i) => i === 0 || dia === dias[i - 1]! + 1);
  if (seguidos) return `${DIAS[dias[0]!]} a ${DIAS[dias.at(-1)!]}`;
  const nombres = dias.map((dia) => DIAS[dia]!);
  return nombres.length < 2 ? nombres.join('') : `${nombres.slice(0, -1).join(', ')} y ${nombres.at(-1)}`;
}
/** «Lunes a sábado, de 6:00 a. m. a 11:00 a. m.»: así se guarda y así lo leen Distribución y quien revisa. */
export function escribirHorario({ dias, desde, hasta }: Horario): string {
  const horas = desde && hasta ? `de ${hora12(desde)} a ${hora12(hasta)}${hasta <= desde ? ' del día siguiente' : ''}` : desde ? `desde las ${hora12(desde)}` : hasta ? `hasta las ${hora12(hasta)}` : '';
  const texto = [textoDias([...dias].sort((a, b) => a - b)), horas].filter(Boolean).join(', ');
  return texto && texto[0]!.toUpperCase() + texto.slice(1);
}

const HORA = /(\d{1,2}):(\d{2}) ([ap])\. m\./g;
/** Lee un horario ya guardado; null = se escribió a mano de otra forma y se respeta tal cual. */
export function leerHorario(texto: string): Horario | null {
  if (!texto.trim()) return SIN_HORARIO;
  const minusculas = texto.toLowerCase();
  const horas = [...minusculas.matchAll(HORA)].map(([, h, m, parte]) => `${String((Number(h) % 12) + (parte === 'p' ? 12 : 0)).padStart(2, '0')}:${m}`);
  const nombrados = DIAS.flatMap((dia, i) => (new RegExp(`(^|[ ,])${dia}(?=$|[ ,])`).test(minusculas) ? [i] : []));
  const [primero, ultimo] = nombrados;
  const dias = minusculas.startsWith('todos los días') ? DIAS.map((_, i) => i)
    : nombrados.length === 2 && minusculas.startsWith(`${DIAS[primero!]} a `) ? DIAS.flatMap((_, i) => (i >= primero! && i <= ultimo! ? [i] : [])) : nombrados;
  const horario = { dias, desde: minusculas.includes('hasta las') ? '' : horas[0] ?? '', hasta: minusculas.includes('hasta las') ? horas[0] ?? '' : horas[1] ?? '' };
  // Solo vale si al escribirlo sale exactamente lo mismo: así no se pierde nada de lo que alguien puso
  return escribirHorario(horario) === texto.trim() ? horario : null;
}
