const PASOS = [1, 2, 5];

/** Los números del eje, de 0 a un poco más que lo más alto. Son clientes: nunca hay medios. */
export function escala(maximo: number, lineas = 5): number[] {
  for (let potencia = 1; ; potencia *= 10) {
    const paso = PASOS.map((uno) => uno * potencia).find((uno) => uno * lineas >= maximo);
    if (paso) return Array.from({ length: Math.max(1, Math.ceil(maximo / paso)) + 1 }, (_, i) => i * paso);
  }
}
