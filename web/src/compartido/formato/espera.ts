const MINUTO = 60_000;

/** «35 min», «3 h 20 min» o «2 días 4 h». */
export function tiempoEspera(desde: string, ahora = Date.now()): string {
  const minutos = Math.max(0, Math.floor((ahora - new Date(desde).getTime()) / MINUTO));
  if (minutos < 1) return 'menos de 1 min';
  const horas = Math.floor(minutos / 60);
  if (horas < 1) return `${minutos} min`;
  if (horas < 24) return [`${horas} h`, minutos % 60 && `${minutos % 60} min`].filter(Boolean).join(' ');
  const dias = Math.floor(horas / 24);
  return [dias === 1 ? '1 día' : `${dias} días`, horas % 24 && `${horas % 24} h`].filter(Boolean).join(' ');
}

/** Cuándo se avisa: a la hora, a las 4 horas y una vez por cada día. 0 = todavía no. */
export function nivelEspera(desde: string, ahora = Date.now()): number {
  const horas = (ahora - new Date(desde).getTime()) / (60 * MINUTO);
  if (horas < 1) return 0;
  return horas < 4 ? 1 : horas < 24 ? 2 : 2 + Math.floor(horas / 24);
}
