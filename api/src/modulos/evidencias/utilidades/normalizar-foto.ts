import sharp from 'sharp';

const MAX_LADO = 1_280;
const MAX_PIXELES = 50_000_000;
/** Peso que se busca por foto. Se baja la calidad, y al final el tamaño, solo si hace falta. */
const META_BYTES = 150 * 1_024;
const PASOS = [[MAX_LADO, 70], [MAX_LADO, 56], [MAX_LADO, 44], [1_024, 44], [1_024, 32]] as const;

/**
 * Vuelve a generar la imagen en WebP: ocupa mucho menos, sin datos ocultos (lugar, equipo).
 * Devuelve null si no es una foto.
 */
export async function normalizarFoto(contenido: Buffer): Promise<Buffer | null> {
  try {
    const imagen = sharp(contenido, { limitInputPixels: MAX_PIXELES });
    if (!['jpeg', 'png', 'webp'].includes((await imagen.metadata()).format ?? '')) return null;
    const { data, info } = await imagen.rotate().resize(MAX_LADO, MAX_LADO, { fit: 'inside', withoutEnlargement: true })
      .flatten({ background: '#ffffff' }).raw().toBuffer({ resolveWithObject: true });
    let salida = data;
    for (const [lado, quality] of PASOS) {
      salida = await sharp(data, { raw: { width: info.width, height: info.height, channels: info.channels } })
        .resize(lado, lado, { fit: 'inside', withoutEnlargement: true }).webp({ quality }).toBuffer();
      if (salida.length <= META_BYTES) break;
    }
    return salida;
  } catch {
    return null;
  }
}
