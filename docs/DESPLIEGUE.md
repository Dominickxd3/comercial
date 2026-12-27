# Publicar GP Comercial

Nada de esto se hace sin autorización expresa. Aquí no van IPs, nombres de servidores ni claves.

## Una sola vez

1. **Base:** ejecutar `database/004_usuarios_erp.sql` tal como está. Escribir la cuenta del administrador en `005_primer_administrador.sql` y ejecutarlo. Crear en SQL Server un inicio de sesión solo para la aplicación, escribir su nombre en `006_permisos_aplicacion.sql` y ejecutarlo. Después, 007 a 014 en orden (010 es la suspensión de usuarios; 011, las observaciones del punto; 012, los apartados por corregir; 013, el tipo «Foto del cliente»; 014, el consumo de Google Maps).
2. **Carpeta de fotos:** privada, fuera del sitio de IIS, con permiso de escritura solo para la cuenta del servicio.
3. **`api/.env`:** copiar `api/.env.example` y completarlo en el servidor. `AUTH_SECRET` es nuevo y aleatorio, distinto al de RutasGP.
4. **Servicio de Windows** propio, con Node 22 y `NODE_ENV=production`, en el puerto 3100 y solo en `127.0.0.1`.
5. **IIS:** sitio nuevo con HTTPS que reenvía todo al puerto 3100, menos `/config-mapa.js`. El límite de subida debe admitir 10 MB. Sin HTTPS no funcionan la sesión, la cámara ni la ubicación, y **sin ubicación nadie puede ingresar**. Instalar la característica «Protocolo WebSocket» de IIS y dejar pasar `/api/tiempo-real`: sin ella no llegan los avisos en vivo. `sw.js` e `index.html` no se guardan en caché.
6. **Google Cloud:** permitir el dominio nuevo en la clave de mapas (Maps JavaScript API y Places API New, con tope diario) y en el cliente de ingreso con Google. Copiar `web/config-mapa.example.js` como `config-mapa.js` en la carpeta del sitio.
7. **Antivirus:** el servidor debe tener Microsoft Defender activo. Sin él, las fotos se vuelven a generar pero no pasan por antivirus. La cuenta del servicio necesita poder ejecutarlo.
8. **Respaldos:** la base `DB_GP_Comercial` y la carpeta de fotos, juntas. Probar una restauración.

## Cada versión

1. En la PC de desarrollo: `npm ci`, `npm run typecheck`, `npm test` y `npm run build`.
2. Publicar un commit exacto con `api/dist` y `web/dist`, sin `.env` ni `config-mapa.js`.
3. En el servidor: `npm ci --omit=dev`, reiniciar el servicio y comprobar `/api/salud`.
4. Si algo falla, volver al commit anterior y reiniciar.

## Antes del piloto

- En un celular real, con HTTPS: instalar la aplicación, dar la ubicación, tomar una foto, guardar sin señal y ver que sube al volver.
- Con dos vendedores reales: cada uno ve solo sus clientes y un segundo ingreso cierra el primero.
- Cambiar la contraseña de administración de SQL Server.
- Revisar con asesoría legal el aviso de datos personales y ubicación (Ley 29733).
- Revisar las condiciones de Google Maps: limitan guardar las coordenadas que devuelve su buscador (`latitud_google` y `longitud_google`). El punto que marca el vendedor es dato propio.
