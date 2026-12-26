import { Paginator } from 'primereact/paginator';

export function Paginas({ pagina, porPagina, total, alCambiar }: { pagina: number; porPagina: number; total: number; alCambiar: (pagina: number) => void }) {
  if (total <= porPagina) return null;
  return (
    <Paginator first={(pagina - 1) * porPagina} rows={porPagina} totalRecords={total}
      template={{ layout: 'PrevPageLink CurrentPageReport NextPageLink', CurrentPageReport: ({ first, last, totalRecords }) => <span>{first}–{last} de {totalRecords.toLocaleString('es-PE')}</span> }}
      onPageChange={({ page }) => { alCambiar(page + 1); window.scrollTo(0, 0); }} />
  );
}
