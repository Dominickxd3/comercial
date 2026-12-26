import type { ChangeEvent, FormEvent } from 'react';

/** Lo que NO entra en cada recuadro. Todos aceptan letras o números; los signos, solo donde el dato no existe sin ellos. */
const FUERA = {
  letras: /[^\p{L}\p{M}\s]/gu,
  numeros: /\D/g,
  texto: /[^\p{L}\p{M}\d\s]/gu,
  /** «Av. Perú 123-B, Mz. A», «S/N», «N° 5». */
  direccion: /[^\p{L}\p{M}\d\s.,/°º-]/gu,
  correo: /[^A-Za-z\d@._+-]/g,
  usuario: /[^\p{L}\d@._ -]/gu,
  /** Auditoría también busca por IP, que no existe sin puntos. */
  ip: /[^\p{L}\p{M}\d\s.]/gu,
  hora: /[^\d:.\sapmAPM]/g,
};
export type Escritura = keyof typeof FUERA;

export const limpiar = (tipo: Escritura, texto: string): string => texto.replace(FUERA[tipo], '');

/** Para un `<input>` o `<textarea>`: la tecla que no corresponde no se escribe, y de lo pegado queda solo lo permitido. */
export function escribir(tipo: Escritura, alCambiar: (texto: string) => void) {
  return {
    onBeforeInput: (event: FormEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const { data } = event as unknown as { data?: string | null };
      if (data && limpiar(tipo, data) === '') event.preventDefault();
    },
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => alCambiar(limpiar(tipo, event.target.value)),
  };
}
