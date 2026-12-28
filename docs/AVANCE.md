# Avance del proyecto

**Al 27/12/2026.** El portal está construido y probado en local. Todavía no está publicado en el servidor.

| Etapa | Estado |
| --- | --- |
| 1. Base, carga inicial y copia del ERP | Hecho |
| 2. API, portal del vendedor y administración | Hecho y probado en local |
| 3. Publicar en el servidor | Pendiente |
| 4. Piloto con uno o dos vendedores | Pendiente |
| 5. Llevar los puntos confirmados a las geocercas de RutasGP | Pendiente |
| 6. Ingreso de pedidos en el mismo portal | Pendiente |

## Hecho

**Ingreso**

- Pantalla de ingreso animada, con usuario y contraseña o con Google, y pantalla de carga.
- Aviso propio para la sesión terminada y para los errores.

**Inicio según el rol**

- Vendedor y distribución: cuántos clientes faltan de cada dato, composición de la cartera, lo que hay por atender y los últimos clientes trabajados.
- Supervisor y administrador: los cinco vendedores con más avance, la composición de la cartera y la actividad reciente del equipo.

**Registro del cliente**

- Ubicación, fotografías y contactos en tres apartados, en ese orden.
- La dirección se actualiza al mover el marcador. El mapa es de referencia y se crea una sola vez por visita.
- «Foto del cliente», al menos una foto obligatoria y horario de visita obligatorio.
- Aviso de contacto repetido.
- Lo guardado queda cerrado para el vendedor. La corrección se pide por apartado.

**Supervisión y administración**

- Bandeja de revisión y Excel.
- Reportes con gráficos interactivos por día, por persona y por tipo de registro, con el detalle de cada cliente en una ventana.
- Permisos por persona, también para los vendedores que aún no tienen acceso.
- Equipo en tabla y sincronización del ERP agrupada por día, con la cartera de cada cliente.
- Filtros que funcionan al tocar una tarjeta en Equipo, Clientes y Mapa.
- Seguridad y auditoría en una sola pantalla.
- El historial de cambios de un cliente lo ven solo supervisores y administradores.

**Copia del ERP**

- Cada 5 minutos, solo lectura.
- Con una pantalla abierta, la API revisa cada 10 segundos si algo cambió y adelanta la copia. Comprobado con cambios reales.
- Cliente inactivado: aviso para el administrador y el supervisor; al vendedor y a distribución les queda en la campana.

**Base de datos**

- Los scripts 010 a 015 y el 017 están aplicados.

**Pruebas**

- 207 pruebas automáticas en verde.
- Las pantallas se revisaron con datos de ejemplo, en computadora y celular.

## Falta

**Por comprobar**

- Los avisos por rol y las pantallas nuevas, con usuarios y datos reales.
- Las primeras fotos: están registradas, pero sus archivos quedaron en otro equipo y hay que copiarlos.
- En celulares reales: instalación, cámara, ubicación y registro sin señal.

**Para publicar** (pasos en [DESPLIEGUE.md](DESPLIEGUE.md))

- Servidor con HTTPS y avisos en vivo a través de IIS.
- Permisos de la cuenta de la aplicación para leer el ERP e iniciar la copia, y `ERP_SERVIDOR_ENLAZADO` en su configuración.
- Límites de uso y dominio permitido en la clave de Google Maps.
- Respaldo de la base y las fotos juntas, con una restauración de prueba.

**Antes del piloto**

- Dar acceso a los supervisores y a los vendedores que participen.
- Revisar con asesoría legal el aviso de datos personales y ubicación, y las condiciones de Google Maps.
