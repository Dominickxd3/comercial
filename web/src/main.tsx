import React from 'react';
import ReactDOM from 'react-dom/client';
import { addLocale, locale, localeOptions, PrimeReactProvider } from 'primereact/api';

import 'primereact/resources/themes/lara-light-blue/theme.css';
import 'primeicons/primeicons.css';
import './estilos/main.scss';

import { instalarAplicacion } from './compartido/sinConexion/aplicacion';
import App from './App';

addLocale('es', { accept: 'Sí', reject: 'Cancelar', emptyMessage: 'Sin resultados', emptyFilterMessage: 'Sin resultados',
  aria: {
    ...(localeOptions('en') as { aria: Record<string, string> }).aria, close: 'Cerrar', selectAll: 'Todos elegidos', unselectAll: 'Ninguno elegido',
    firstPageLabel: 'Primera página', lastPageLabel: 'Última página', nextPageLabel: 'Página siguiente', prevPageLabel: 'Página anterior', pageLabel: 'Página {page}',
    zoomImage: 'Ampliar foto', zoomIn: 'Acercar', zoomOut: 'Alejar', rotateRight: 'Girar a la derecha', rotateLeft: 'Girar a la izquierda',
  },
});
// Algunos componentes leen el idioma global y no el del proveedor
locale('es');

// Tras publicar una versión, una página abierta puede pedir un archivo que ya no existe: se recarga una vez
window.addEventListener('vite:preloadError', (event) => {
  if (Date.now() - Number(sessionStorage.getItem('gpc.recarga') ?? 0) < 60_000) return;
  event.preventDefault();
  sessionStorage.setItem('gpc.recarga', String(Date.now()));
  window.location.reload();
});

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', instalarAplicacion);
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <PrimeReactProvider value={{ locale: 'es' }}><App /></PrimeReactProvider>
  </React.StrictMode>,
);
