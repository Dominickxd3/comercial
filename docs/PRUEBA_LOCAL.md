# Ver GP Comercial desde la PC

Dirección: http://localhost:5174. Desde el 25/12/2026 está conectado a la base real `DB_GP_Comercial`:
se entra con el usuario y la contraseña del ERP, y solo si un administrador dio acceso en Personas.

- Los accesos, puntos y contactos que se guarden son reales. El ERP nunca se modifica.
- Las fotos se guardan en esta PC (`privado/fotos`) hasta publicar el portal: no subir fotos definitivas.
- Para levantar la API con la base real, desde `api/`: `node --env-file=.env.servidor dist/main.js`.
- Las cuentas de prueba (`jefa`, `vendedor`, `super`) solo existen en la base local y ya no entran aquí.
