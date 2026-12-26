/** El marcador rojo de Google Maps: gota con un punto oscuro. La punta señala el lugar exacto. */
const PIN = '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="50" viewBox="0 0 27 43"><path d="M13.5.75C6.46.75.75 6.46.75 13.5c0 4.9 2.5 7.9 5 11.2 2.9 3.8 5.6 7.9 6.4 14.2.2 1.7.6 3.3 1.35 3.3s1.15-1.6 1.35-3.3c.8-6.3 3.5-10.4 6.4-14.2 2.5-3.3 5-6.3 5-11.2C26.25 6.46 20.54.75 13.5.75z" fill="#ea4335" stroke="#b31412"/><circle cx="13.5" cy="13.5" r="4.6" fill="#b31412"/></svg>';

export const pinGoogle = (): google.maps.Icon => ({
  url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(PIN)}`, scaledSize: new google.maps.Size(32, 50),
  anchor: new google.maps.Point(16, 50), labelOrigin: new google.maps.Point(16, 16),
});

/** El punto azul de «estás aquí». */
export const puntoAzul = (): google.maps.Symbol => ({
  path: google.maps.SymbolPath.CIRCLE, scale: 8, fillColor: '#4285f4', fillOpacity: 1, strokeColor: '#fff', strokeWeight: 3,
});
