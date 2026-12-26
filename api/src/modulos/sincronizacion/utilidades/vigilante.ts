export interface Fuente {
  /** Sin nadie mirando basta la copia de cada 5 minutos. */
  hayPantallas: () => boolean;
  huella: () => Promise<string>;
  /** Adelanta la copia y espera a que termine. */
  copiar: () => Promise<void>;
  avisar: () => void;
}

/** Compara la huella de los clientes del ERP con la anterior: solo si cambió se copia y se avisa a las pantallas. */
export class Vigilante {
  private anterior: string | null = null;
  private readonly fuente: Fuente;

  constructor(fuente: Fuente) { this.fuente = fuente; }

  /** Dice si hubo un cambio. Si la copia falla, la huella no se da por vista y se vuelve a intentar. */
  async revisar(): Promise<boolean> {
    if (!this.fuente.hayPantallas()) return false;
    const actual = await this.fuente.huella();
    if (this.anterior === null) this.anterior = actual;
    if (this.anterior === actual) return false;
    await this.fuente.copiar();
    this.anterior = actual;
    this.fuente.avisar();
    return true;
  }
}
