export interface Barra { clave: string; texto: string; valor: number; alTocar?: () => void }

/** Barras horizontales para comparar: el nombre, su barra y el número al final. */
export function BarrasLado({ titulo, nota, tono, barras }: { titulo: string; nota: string; tono: 'clientes' | 'registro'; barras: Barra[] }) {
  const maximo = Math.max(1, ...barras.map(({ valor }) => valor));
  return (
    <section className="lado">
      <h2>{titulo}</h2><p>{nota}</p>
      <ul>{barras.map(({ clave, texto, valor, alTocar }) => {
        const fila = <><span title={texto}>{texto}</span><i><i className={`grafico__${tono}`} style={{ width: `${(valor / maximo) * 100}%` }} /></i><b>{valor.toLocaleString('es-PE')}</b></>;
        return <li key={clave}>{alTocar ? <button type="button" onClick={alTocar}>{fila}</button> : <div>{fila}</div>}</li>;
      })}</ul>
    </section>
  );
}
