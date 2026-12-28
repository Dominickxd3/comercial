export interface Barra { clave: string; texto: string; valor: number; color?: string; /** Lo que se lee al pasar por encima. */ datos: [string, number][]; alTocar: () => void }

/** Barras horizontales para comparar. Al pasar por una se resalta y muestra sus datos; al tocarla se abre su detalle. */
export function BarrasLado({ titulo, nota, barras }: { titulo: string; nota: string; barras: Barra[] }) {
  const maximo = Math.max(1, ...barras.map(({ valor }) => valor));
  return (
    <section className="lado">
      <h2>{titulo}</h2><p>{nota}</p>
      <ul>{barras.map(({ clave, texto, valor, color, datos, alTocar }) => (
        <li key={clave}>
          <button type="button" disabled={valor === 0} onClick={alTocar} aria-label={`${texto}: ${valor}. Ver detalle`}>
            <span title={texto}>{texto}</span><i><i style={{ width: `${(valor / maximo) * 100}%`, background: color }} /></i><b>{valor.toLocaleString('es-PE')}</b>
          </button>
          {valor > 0 && datos.length > 0 && <div className="globo" aria-hidden="true"><strong>{texto}</strong>{datos.map(([nombre, cuantos]) => <span key={nombre}>{nombre}<b>{cuantos.toLocaleString('es-PE')}</b></span>)}</div>}
        </li>
      ))}</ul>
    </section>
  );
}
