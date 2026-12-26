/** Lo que falta o está mal, por campo: el texto se muestra debajo de cada uno. */
export type Faltantes<T extends string> = Partial<Record<T, string>>;

export const vacio = (texto: string | null | undefined): boolean => !texto?.trim();

/** Lleva a la persona al primer campo marcado en rojo. */
export function irAlPrimero(formulario: HTMLFormElement): void {
  requestAnimationFrame(() => {
    const campo = formulario.querySelector<HTMLElement>('.campo--falta');
    campo?.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    // Una lista se abriría sola al enfocarla y taparía los demás avisos
    campo?.querySelector<HTMLElement>('input:not([role="combobox"]):not([readonly]), textarea')?.focus({ preventScroll: true });
  });
}
