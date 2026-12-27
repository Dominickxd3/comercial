/** El marcador rojo de Google Maps: gota con un punto oscuro. La punta señala el lugar exacto. */
const PIN = '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="50" viewBox="0 0 27 43"><path d="M13.5.75C6.46.75.75 6.46.75 13.5c0 4.9 2.5 7.9 5 11.2 2.9 3.8 5.6 7.9 6.4 14.2.2 1.7.6 3.3 1.35 3.3s1.15-1.6 1.35-3.3c.8-6.3 3.5-10.4 6.4-14.2 2.5-3.3 5-6.3 5-11.2C26.25 6.46 20.54.75 13.5.75z" fill="#ea4335" stroke="#b31412"/><circle cx="13.5" cy="13.5" r="4.6" fill="#b31412"/></svg>';

const enlace = (dibujo: string): string => `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(dibujo)}`;
export const DIBUJO_PIN = enlace(PIN);

/** Marcador de cliente: gota del color de su clasificación con una persona. El nombre va encima. */
export const dibujoCliente = (color: string): string => enlace(`<svg xmlns="http://www.w3.org/2000/svg" width="34" height="42" viewBox="0 0 34 42"><path d="M17 1C8.2 1 1 8.1 1 16.8 1 28 17 41 17 41s16-13 16-24.2C33 8.1 25.8 1 17 1z" fill="#fff"/><path d="M17 3.5C9.6 3.5 3.6 9.5 3.6 16.8c0 9 13.4 20.8 13.4 20.8s13.4-11.8 13.4-20.8C30.4 9.5 24.4 3.5 17 3.5z" fill="${color}"/><g fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><circle cx="17" cy="13" r="3.4"/><path d="M10.8 23.2c0-3 2.6-4.6 6.2-4.6s6.2 1.6 6.2 4.6"/></g></svg>`);
