const RADIO_TIERRA_M = 6_371_000;
const LADOS = 48;

/** Contorno de un círculo en metros, como lista de [longitud, latitud]. El último punto repite el primero. */
export function contorno({ latitude, longitude }: { latitude: number; longitude: number }, radioM: number): [number, number][] {
  const alto = (radioM / RADIO_TIERRA_M) * (180 / Math.PI);
  const ancho = alto / Math.cos((latitude * Math.PI) / 180);
  return Array.from({ length: LADOS + 1 }, (_, i) => {
    const giro = ((i % LADOS) / LADOS) * 2 * Math.PI;
    return [longitude + ancho * Math.cos(giro), latitude + alto * Math.sin(giro)];
  });
}
