---
name: nestjs-security
description: Seguridad de la API de GP Comercial - sesiones, permisos por cartera, validación, archivos, auditoría y secretos. Úsala al agregar o cambiar una ruta, una guardia, el ingreso, la subida de archivos o la configuración, y al revisar un cambio antes de publicarlo.
---

# Seguridad de la API

## Cada ruta nueva

1. La sesión es obligatoria por defecto (`SesionGuard` global). `@Publico()` solo para salud e ingreso.
2. ¿Es solo para un rol? `@SoloRoles('ADMIN')`. Ocultar el botón no es un permiso.
3. ¿Usa un cliente? `CarteraService.exigir` para ver y `exigirEdicion` para registrar, antes de leer nada más.
4. ¿Usa un punto, contacto o foto? Comprobar que pertenece a ese cliente, no confiar en el id recibido.
5. Validar todo en `validaciones/` y construir un objeto nuevo; nunca pasar `body` a un servicio.
6. Lo ajeno responde 404 con el mismo mensaje que lo inexistente.

## Ingreso y sesión

- La contraseña del ERP solo se compara: no se guarda, no se registra y no se devuelve.
- La sesión vive en SQL: una por persona, 12 horas como máximo, 4 sin uso, y se corta al retirar el acceso.
- Cookie `HttpOnly`, `SameSite=Strict`, `Secure` en producción. Nada de sesión en `localStorage`.
- Las escrituras que no salen del propio portal se rechazan (`Sec-Fetch-Site`).
- Cinco contraseñas incorrectas bloquean 10 minutos. El mensaje no dice si la cuenta existe.

## Archivos

- Volver a generar la imagen con Sharp; no confiar en el nombre, la extensión ni el tipo declarado.
- Nombre aleatorio, carpeta privada, lectura solo a través de la API con permiso sobre el cliente.

## Personas y registros

- La ubicación se pide solo al guardar y con aviso visible. Sin permiso se guarda igual y se anota el motivo.
- Distancia, IP y navegador se ven solo en Auditoría.
- En los registros del servidor no van contraseñas, cookies, tokens, teléfonos ni correos.

## Configuración

- Secretos solo en `api/.env`. La clave de Google Maps va restringida por dominio y API.
- En producción: Swagger cerrado, CSP y HSTS activos, `AUTH_SECRET` de 32 caracteres o más.
- `npm audit --omit=dev` antes de publicar, leyendo cada hallazgo.

## Pruebas mínimas

Sin sesión 401; otra cartera 404; otro rol 403; sesión reemplazada y acceso retirado 401 al instante;
versión vieja 409; archivo que no es imagen 400; orden desde otra página 403.
