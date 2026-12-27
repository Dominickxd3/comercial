const CLAVE = 'gpc.sonido';
const PAUSA_MS = 1_500;
let contexto: AudioContext | null = null;
let ultimo = 0;

export const sonidoActivo = (): boolean => { try { return localStorage.getItem(CLAVE) !== '0'; } catch { return true; } };
export function fijarSonido(activo: boolean): void { try { localStorage.setItem(CLAVE, activo ? '1' : '0'); } catch { /* solo dura esta visita */ } }

/** El navegador no deja sonar nada hasta el primer toque de la persona: aquí se aprovecha ese toque. */
export function prepararSonido(): () => void {
  const alTocar = () => { contexto ??= new AudioContext(); void contexto.resume().catch(() => undefined); };
  window.addEventListener('pointerdown', alTocar, { once: true });
  window.addEventListener('keydown', alTocar, { once: true });
  return () => { window.removeEventListener('pointerdown', alTocar); window.removeEventListener('keydown', alTocar); };
}

/** Dos notas suaves para lo normal; tres graves para lo que pide atención. Se generan aquí, sin archivos de audio. */
export function sonar(alerta: boolean): void {
  if (!sonidoActivo() || contexto?.state !== 'running' || Date.now() - ultimo < PAUSA_MS) return;
  ultimo = Date.now();
  const inicio = contexto.currentTime + 0.02;
  (alerta ? [440, 349, 440] : [660, 880]).forEach((hercios, i) => {
    const cuando = inicio + i * 0.14;
    const nota = contexto!.createOscillator();
    const volumen = contexto!.createGain();
    nota.type = 'sine';
    nota.frequency.value = hercios;
    volumen.gain.setValueAtTime(0.0001, cuando);
    volumen.gain.exponentialRampToValueAtTime(0.16, cuando + 0.015);
    volumen.gain.exponentialRampToValueAtTime(0.0001, cuando + 0.24);
    nota.connect(volumen).connect(contexto!.destination);
    nota.start(cuando);
    nota.stop(cuando + 0.26);
  });
}
