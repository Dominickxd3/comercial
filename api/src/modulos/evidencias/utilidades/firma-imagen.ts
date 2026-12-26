/** El archivo empieza como un JPG, PNG o WebP de verdad. Lo demás no llega ni a abrirse, diga lo que diga su nombre. */
export function esImagen(contenido: Buffer): boolean {
  const empieza = (...bytes: number[]) => bytes.every((byte, i) => contenido[i] === byte);
  return empieza(0xff, 0xd8, 0xff) || empieza(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)
    || (contenido.toString('latin1', 0, 4) === 'RIFF' && contenido.toString('latin1', 8, 12) === 'WEBP');
}
