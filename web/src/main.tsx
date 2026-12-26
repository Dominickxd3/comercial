import React from 'react';
import ReactDOM from 'react-dom/client';
import { addLocale, locale, localeOptions, PrimeReactProvider } from 'primereact/api';

import 'primereact/resources/themes/lara-light-blue/theme.css';
import 'primeicons/primeicons.css';
import './estilos/main.scss';

import { instalarAplicacion } from './compartido/sinConexion/aplicacion';
import App from './App';

// Los usa el calendario, pero no están en los tipos de PrimeReact
const CALENDARIO: Record<string, string> = { chooseMonth: 'Elegir mes', chooseYear: 'Elegir año', nextMonth: 'Mes siguiente', prevMonth: 'Mes anterior', nextYear: 'Año siguiente', prevYear: 'Año anterior' };
addLocale('es', { accept: 'Sí', reject: 'Cancelar', emptyMessage: 'Sin resultados', emptyFilterMessage: 'Sin resultados', firstDayOfWeek: 1, today: 'Hoy', clear: 'Limpiar',
  dayNames: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], dayNamesShort: ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'], dayNamesMin: ['D', 'L', 'M', 'X', 'J', 'V', 'S'],
  monthNames: ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Setiembre', 'Octubre', 'Noviembre', 'Diciembre'],
  monthNamesShort: ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov', 'Dic'],
  aria: {
    ...(localeOptions('en') as { aria: Record<string, string> }).aria, close: 'Cerrar', selectAll: 'Todos elegidos', unselectAll: 'Ninguno elegido',
    firstPageLabel: 'Primera página', lastPageLabel: 'Última página', nextPageLabel: 'Página siguiente', prevPageLabel: 'Página anterior', pageLabel: 'Página {page}',
    ...CALENDARIO,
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
