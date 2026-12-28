# GP Comercial

Portal web donde los vendedores de Grupo Pecuario mantienen al día los datos de sus clientes: dónde se entrega, cómo se ve el local y a quién llamar. Los clientes llegan del ERP, que el portal **solo lee**. Funciona en computadora y celular, y también sin internet.

> Este repositorio es público: aquí no van IPs, nombres de servidores, usuarios, contraseñas ni claves.

- [Quién hace qué](#quién-hace-qué)
- [Qué se puede hacer](#qué-se-puede-hacer)
- [Resumen por módulo](#resumen-por-módulo)
- [Reglas del negocio](#reglas-del-negocio)
- [Tecnologías y estructura](#tecnologías-y-estructura)
- [Ponerlo en marcha](#ponerlo-en-marcha)
- [Base de datos](#base-de-datos)
- [Seguridad](#seguridad)
- [Pruebas](#pruebas)
- [Avance y documentación](#avance-y-documentación)

## Quién hace qué

| Rol | Clientes que ve | Qué puede hacer |
| --- | --- | --- |
| Vendedor | Los de sus carteras | Registra ubicación, fotos y contactos, y clasifica al cliente |
| Supervisor | Los de su equipo | Lo mismo, y además aprueba u observa registros y consulta reportes |
| Distribución | Todos | Consulta y revisa ubicaciones. No edita datos |
| Administrador | Todos | Todo lo anterior, más accesos, avance, seguridad, auditoría y sincronización |

Las carteras de cada persona son las que tiene en el ERP. Si allá cambian, aquí se actualizan solas.

## Qué se puede hacer

### Inicio

Cada persona ve un resumen con los datos de su rol. El vendedor y distribución ven cuánto falta registrar, la composición de la cartera y lo que tienen por atender. El supervisor y el administrador ven los cinco vendedores con más avance y la actividad reciente del equipo.

### Clientes

- Lista con búsqueda por nombre, RUC o DNI, y filtros por estado, tipo, vendedor y cartera.
- El documento se muestra completo, como está en el ERP, con su símbolo final si lo tiene.
- Clasificación: **directo**, **principal** (puede tener varios terceros) o **tercero** (depende de un principal).
- Exportación a Excel.

### Ficha del cliente

Tiene tres apartados que se guardan por separado:

1. **Ubicación:** se busca la dirección en Google Maps, se ajusta el marcador y se completan departamento, provincia y distrito. El sistema avisa si el marcador no coincide con la dirección. También se indican los días y el horario de visita. Al mover el marcador, la dirección se actualiza.
2. **Fotografías:** una sola opción para agregar, indicando qué muestra: el cliente, la fachada, el ingreso de mercadería, una referencia exterior u otra. «Tomar foto» abre la cámara, también en la computadora.
3. **Contactos:** nombre, cargo, teléfono, WhatsApp y correo. Avisa si ese contacto ya existe.

Lo que el vendedor guarda queda cerrado: solo puede cambiarlo si el supervisor o el administrador le pide una corrección, y únicamente en el apartado que le indiquen.

Lo escrito en ubicación y contactos se conserva si la página se recarga.

### Mapa y revisión

- Todos los mapas usan el de Google insertado como página, que no usa la clave ni gasta la cuota; los íconos se dibujan encima. Al mover el marcador, la calle y el distrito se leen de OpenFreeMap (datos de OpenStreetMap), también sin costo. Sin internet se usa OpenFreeMap; las zonas ya vistas quedan guardadas en el equipo.
- Mapa de clientes con un ícono por tipo y el nombre. Al tocar uno, el mapa se acerca y muestra su ficha.
- Bandeja para aprobar un registro o pedir su corrección, con el historial de cambios.

### Reportes

- **Por fecha:** clientes trabajados y aprobados, en barras. Hasta un mes se ve semana por semana, día por día; más largo, por semana o por mes.
- **Clientes por persona**, cada una con su color, y **qué se registró**: ubicaciones, fotografías, contactos y clasificaciones.
- Los gráficos responden: al pasar por una barra se ven sus datos y al tocarla se abre una ventana con la dirección, el contacto, las fotos y el estado de cada cliente.
- Filtros por fecha, supervisor y cartera. Se exporta a Excel.

### Administración

- **Equipo:** tabla con cada vendedor, sus carteras por nombre, cuántos clientes lleva y si tiene acceso.
- **Consumo de mapas:** consultas a Google Maps de hoy y del mes, por servicio. Desde ahí se cambia la clave del mapa, que se prueba con Google antes de guardarse.
- **Avance comercial:** cuánto lleva registrado cada vendedor.
- **Permisos:** qué ve y qué puede hacer cada persona, acción por acción. También salen los vendedores sin acceso, para dárselo ahí mismo.
- **Usuarios y accesos:** dar acceso, cambiar el rol, suspender y cerrar sesiones. Las cuentas no se eliminan.
- **Solicitudes de acceso:** quien comprueba su cuenta del ERP o de Google y aún no tiene acceso queda como solicitud; el administrador recibe el aviso y la acepta o la rechaza ahí mismo.
- **Seguridad y auditoría:** quién hizo qué, cuándo y desde dónde, con mapa; ingresos fallidos, cambios de permisos, sesiones abiertas y accesos suspendidos.
- **Sincronización ERP:** clientes nuevos, inactivados, reactivados o que cambiaron de cartera, agrupados por día y con su cartera; y el resultado de las últimas copias.

### Avisos, ventanas y uso sin internet

- Avisos en vivo con sonido. Cada notificación lleva a la pantalla que corresponde. Si un cliente se inactiva en el ERP, el administrador y el supervisor de esa cartera reciben el aviso; al vendedor y a distribución les queda en la campana.
- Las ventanas de detalle y de edición se cierran solo con la X o con Esc: tocar fuera no las cierra.
- Se instala como aplicación (PWA). Sin señal, vendedores y supervisores siguen consultando y registrando; lo guardado se sube al volver la conexión.

## Resumen por módulo

| Módulo | Qué se construyó |
| --- | --- |
| Acceso | Ingreso con el usuario del ERP o con Google, una sesión por persona, solicitudes de acceso y ubicación obligatoria |
| Inicio | Resumen según el rol, composición de la cartera, cinco vendedores con más avance y actividad reciente |
| Clientes | Lista con filtros, clasificación en directo, principal o tercero, ficha y Excel |
| Puntos de entrega | Dirección con mapa, distrito y calle automáticos al mover el marcador, horario de visita |
| Fotografías | Cámara en la página, tipos de foto, revisión contra virus y versiones anteriores |
| Contactos | Datos obligatorios y aviso de contacto repetido |
| Mapa | Clientes con ícono por tipo, filtros por cartera y tipo, vista satélite, sin costo |
| Revisión | Aprobar u observar por apartado, con historial de cambios |
| Reportes | Gráficos interactivos, detalle por día, persona o tipo de registro, y Excel |
| Administración | Equipo, avance comercial, usuarios, permisos por persona y consumo de mapas |
| Auditoría | Quién hizo qué, cuándo y desde dónde; sesiones abiertas e ingresos fallidos |
| Sincronización | Copia de clientes del ERP cada 5 minutos y en segundos cuando hay un cambio |
| Tiempo real | Avisos con sonido según el rol y campana de notificaciones |
| Sin conexión | Consulta y registro sin señal; se envía al volver |

## Reglas del negocio

- **Clientes visibles:** los que tienen un pedido o una factura sin anular en los últimos 24 meses, o se crearon en los últimos 90 días. Los demás se ocultan sin borrarse y vuelven si compran.
- **Estados de un punto de entrega:** `BORRADOR` → `CONFIRMADO` → `VALIDADO` u `OBSERVADO`. Para confirmarlo hacen falta el marcador y al menos una foto.
- **Fotos obligatorias:** sin al menos una, el punto queda en borrador y no se pueden guardar los contactos.
- **Datos obligatorios:** todos los del punto y del contacto, también el horario de visita, salvo las observaciones.
- **Escritura:** los recuadros aceptan solo letras o números. Los signos entran únicamente donde el dato los necesita, como una dirección, un correo o una hora.
- **Ubicación del equipo:** es obligatoria para ingresar y se registra al ingresar y al guardar, nunca de forma continua.
- **Historial:** nada se borra. Los cambios guardan el valor anterior, la persona y la fecha.
- **Dato sensible:** el número interno del cliente no se muestra en pantalla.

## Tecnologías y estructura

| Parte | Tecnología |
| --- | --- |
| Web | React 18, TypeScript, Vite 7, PrimeReact 10, SCSS |
| API | NestJS 11 sobre Fastify, WebSocket |
| Base de datos | SQL Server 2014 (`DB_GP_Comercial`) |
| Mapas | Google Maps insertado, sin clave; Google Places solo para buscar una dirección; OpenFreeMap con MapLibre sin internet |
| Fotos | Sharp (WebP) y Microsoft Defender |
| Producción | Windows Server con IIS como proxy inverso |

Es un monolito: una API y una web en el mismo repositorio, separadas por módulos del negocio.

```text
api/src/
  comun/        autenticación, validaciones, HTTP y Excel compartidos
  modulos/      acceso, administracion, auditoria, cartera, clasificacion, consumoMapas, contactos, evidencias,
                permisos, puntosEntrega, reportes, revision, sinConexion, sincronizacion, tiempoReal
web/src/
  compartido/   formularios, mapas, avisos, plantilla y formato
  estilos/      colores, medidas y ajustes de PrimeReact
  modulos/      las pantallas, con la misma división
database/       scripts numerados de SQL Server
docs/           documentación técnica
```

- En la API, los `controladores` solo atienden HTTP, los `servicios` llevan los casos de uso y los `repositorios` el SQL.
- Las carpetas van en español y ningún archivo de código pasa de 700 líneas; una prueba lo comprueba.
- Las demás reglas del proyecto están en [CLAUDE.md](CLAUDE.md).

## Ponerlo en marcha

Hace falta Node 22 o superior, SQL Server y una clave de Google Maps.

1. Instalar las dependencias:

   ```powershell
   npm ci
   ```

2. Copiar `api/.env.example` como `api/.env` y completarlo.
3. Crear `web/.env.development.local` con la clave del mapa en `VITE_GOOGLE_MAPS_API_KEY`.
4. Preparar la [base de datos](#base-de-datos).
5. Levantar la API y la web, cada una en su terminal:

   ```powershell
   npm run dev:api
   ```

   ```powershell
   npm run dev:web
   ```

La web abre en `http://localhost:5174` y espera la API en el puerto 3100. Los archivos `.env` nunca se suben a GitHub.

Para publicar en el servidor, seguir [docs/DESPLIEGUE.md](docs/DESPLIEGUE.md). En producción se necesita HTTPS: sin él no funcionan la sesión, la cámara ni la ubicación.

## Base de datos

Los scripts están en `database/`, se ejecutan en orden y los aplica una persona, nunca el sistema.

| Script | Qué hace |
| --- | --- |
| 001 | Tablas del portal |
| 002 | Copia de clientes y carteras del ERP |
| 003 | Primera copia y tarea que la repite cada 5 minutos |
| 004 | Usuarios del ERP. **No está en este repositorio**; se entrega aparte |
| 005 | Primer administrador |
| 006 | Permisos mínimos de la cuenta de la aplicación |
| 007 | Carteras de cada usuario según el ERP |
| 008 | Solo clientes con movimiento |
| 009 | Clasificación de clientes y registro de ubicación |
| 010 | Suspensión de usuarios |
| 011 | Observaciones del punto de entrega |
| 012 | Apartados que se piden corregir |
| 013 | Tipo de foto «Foto del cliente» |
| 014 | Consumo de Google Maps por día |
| 015 | Permisos por persona, acción por acción: qué ve, qué registra, cambia o quita, qué exporta y qué recibe en tiempo real |
| 016 | Índices para que las consultas principales respondan rápido |
| 017 | Permiso para que los cambios de clientes del ERP lleguen en segundos |

La copia corre cada 5 minutos. Con `ERP_SERVIDOR_ENLAZADO` configurado y alguna pantalla abierta, la API revisa además cada 10 segundos si algo cambió, solo leyendo, y adelanta la copia. Requiere el 017.

Si se repite el 002, hay que volver a ejecutar el 008. El código debe ser compatible con SQL Server 2014.

## Seguridad

- **Ingreso:** con el usuario del ERP o con Google, y solo si un administrador dio acceso. La API no guarda contraseñas. Cinco fallos bloquean la cuenta 10 minutos.
- **Sesión:** una por persona, de 12 horas como máximo y 4 sin uso. Se puede cerrar al instante desde administración.
- **Permisos:** los decide el servidor en cada petición. Cada rol trae los suyos y el administrador los cambia por persona en Seguridad > Permisos; valen al instante. La web descarga solo las pantallas permitidas.
- **Salida de personal:** si la cuenta queda inactiva en el ERP o la persona cesa, pierde el acceso en la siguiente copia.
- **Fotos:** se analizan, se vuelven a generar sin datos ocultos y se guardan en la carpeta de archivos (`ARCHIVOS_DIR`) ordenadas en año, mes, día y cliente. Nunca se conserva el archivo original.
- **Protección general:** límite de peticiones, cookie `HttpOnly` y rechazo de las órdenes enviadas desde otras páginas.

## Pruebas

```powershell
npm run typecheck
```

```powershell
npm test
```

Las pruebas automáticas cubren las reglas del negocio, las validaciones y el límite de líneas por archivo.

## Avance y documentación

El portal está construido y probado en local. **Todavía no está publicado en el servidor.**

- [Avance del proyecto](docs/AVANCE.md): qué está hecho y qué falta
- [Skills usadas](docs/SKILLS.md): las guías con que trabaja el asistente de código
- [Definición técnica](docs/DEFINICION_TECNICA.md)
- [Publicar en el servidor](docs/DESPLIEGUE.md)
- [Ver el portal desde la PC](docs/PRUEBA_LOCAL.md)
