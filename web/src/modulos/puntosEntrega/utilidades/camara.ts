/** En un celular o tableta el propio sistema abre su cámara. En una computadora el navegador solo ofrecería elegir un archivo. */
export const usaCamaraDelSistema = ({ userAgent, maxTouchPoints }: Pick<Navigator, 'userAgent' | 'maxTouchPoints'>): boolean =>
  /Android|iPhone|iPad|iPod/i.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);

/** Por qué no abrió la cámara y qué puede hacer la persona. */
export function motivoCamara(nombre: string): string {
  switch (nombre) {
    case 'NotAllowedError': case 'SecurityError': return 'La cámara está bloqueada. Permítela en el ícono que está junto a la dirección de la página y vuelve a intentarlo.';
    case 'NotFoundError': case 'OverconstrainedError': return 'Este equipo no tiene una cámara conectada. Usa «Galería» o entra desde tu celular.';
    case 'NotReadableError': case 'AbortError': return 'Otro programa está usando la cámara. Ciérralo y vuelve a intentarlo.';
    default: return 'No se pudo abrir la cámara. Vuelve a intentarlo o usa «Galería».';
  }
}
