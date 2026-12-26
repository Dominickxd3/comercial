export interface OpcionTarjeta<T extends string> { valor: T; texto: string; icono: string; total: number | undefined }

/** Números que filtran con un toque. Volver a tocar el elegido deja la primera opción, que es «todos». */
export function TarjetasFiltro<T extends string>({ nombre, valor, opciones, alElegir }: { nombre: string; valor: string; opciones: OpcionTarjeta<T>[]; alElegir: (valor: T) => void }) {
  return (
    <div className="indicadores tarjetas-filtro" role="group" aria-label={nombre}>
      {opciones.map(({ valor: uno, texto, icono, total }) => (
        <button key={uno} type="button" className="indicador" aria-pressed={valor === uno} onClick={() => alElegir(valor === uno ? opciones[0]!.valor : uno)}>
          <i className={`pi ${icono}`} aria-hidden="true" /><span>{texto}</span><strong>{total === undefined ? '…' : total.toLocaleString('es-PE')}</strong>
        </button>
      ))}
    </div>
  );
}
