---
name: gp-comercial-architect
description: Arquitectura, reglas de negocio e integraciones de GP Comercial (portal de vendedores) con el ERP, RutasGP y la app de conductores. Úsala antes de agregar un módulo, cambiar reglas de cartera, puntos, sincronización, PWA, rendimiento o publicación, y al decidir dónde va un código nuevo.
---

# Arquitectura de GP Comercial

Las reglas de código están en `CLAUDE.md`; aquí está el porqué y el negocio. No escribir IPs, servidores, usuarios ni claves.

## Sistemas y quién manda en cada dato

| Sistema | Base | Responsabilidad |
| --- | --- | --- |
| ERP | SQL Server 2022 | Clientes y carteras. **Solo lectura**, por servidor enlazado |
| GP Comercial | `DB_GP_Comercial`, SQL Server 2014 | Puntos de entrega, contactos, fotos, historial. Después, pedidos |
| RutasGP | `DB_GP_DistribucionML`, SQL Server 2014 | Geocercas, despacho y monitoreo. Consumirá los puntos confirmados por una API autorizada |
| GP Rutas (Android) | SQLite y la API de RutasGP | Conductores. No habla con GP Comercial |

- Un sistema no escribe en la base de otro ni usa su sesión o su clave.
- La API no lee otras bases: usuarios y trabajadores del ERP están copiados en `UsuariosERP` y `TrabajadoresERP` (cada 5 min).
- Nunca guardar la contraseña del ERP, solo su huella; se comprueba con `sp_ComprobarClaveERP`.
- `UsuarioCarteras.origen = 'ERP'` cambia sola con el ERP; `MANUAL` la da un administrador.

## Reglas del negocio

- **Cartera** = `cod_vende` del cliente en el ERP; supervisor = `cod_vende2`. No usar `CodVen2025` ni el titular para dar acceso.
- Una persona puede tener varias carteras. Si el ERP mueve un cliente, el acceso cambia con la siguiente copia.
- Tipo de cliente: 210001 directo, 210002 tercero, 210003 principal, 210004 otro; lo demás, sin clasificar.
- Un cliente tiene varios puntos y siempre un principal. **Los vendedores no crean geocercas.**
- Estados: `BORRADOR` → `CONFIRMADO` (marcador y al menos una foto) → `VALIDADO` u `OBSERVADO` (no lo decide el vendedor).
  Editar un punto validado lo devuelve a `CONFIRMADO`. RutasGP debe usar solo los validados o confirmados que se acuerden.
- Las coordenadas del ERP son una referencia, nunca un punto confirmado.
- Orden alfabético por nombre y, si coincide, por correlativo. El correlativo no se renumera.

## Sincronización con el ERP

- SQL Agent cada 5 minutos: `sp_SincronizarClientesERP` lee y `sp_AplicarClientesERP` compara y aplica.
- Es repetible, no corre dos veces a la vez y rechaza una lectura con menos del 80 % de los clientes vigentes.
- Un cliente que desaparece queda inactivo con su historial. Lo que registró el vendedor nunca se sobrescribe.

## Rendimiento

- Listas paginadas y filtradas en SQL; nunca traer toda la cartera a la web.
- El mapa se carga al abrir el editor. Google Places se consulta al presionar «Buscar», no por cada tecla.
- Las fotos se reducen en el equipo antes de subir y se normalizan en el servidor.
- Empezar con una sola copia de la API. Si algún día hay varias, mover a SQL el conteo de intentos de ingreso.

## PWA

- El service worker solo guarda la página «sin conexión». Nunca cartera, fotos ni respuestas de la API.
- No se promete guardar sin internet. Si falla, conservar lo escrito en pantalla y permitir reintentar.

## Publicación (Windows Server e IIS)

- IIS recibe HTTPS y pasa a la API Node, que también sirve la web. Servicio de Windows propio, puerto propio.
- Se publica un commit exacto. `.env` y la carpeta de fotos viven fuera de la carpeta publicada.
- Orden: respaldo, scripts SQL, publicación, `/api/salud`, ingreso de prueba. Tener lista la versión anterior.
- **Nunca cambiar producción sin autorización.** Entregar al usuario el bloque completo para pegar, no líneas sueltas por editar.

## Antes de aceptar un cambio

1. ¿El dato es del ERP? Entonces aquí no se edita.
2. ¿Otro vendedor podría verlo cambiando un número en la dirección? Probarlo.
3. ¿Queda en el historial quién, cuándo y qué había antes?
4. ¿Es un paso más para el vendedor en la calle? Quitarlo si no protege nada.
