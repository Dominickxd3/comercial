# GP Comercial — Portal de vendedores: definición técnica

**25/12/2026 · Definición aprobada en sus dos decisiones abiertas y construida en su primera versión. Sin publicar.**

Decisiones tomadas por el responsable: **proyecto aparte** (repositorio, API y servicio propios) e ingreso con el **usuario del ERP o con Google**. La base está creada y cargada, y la copia del ERP corre cada 5 minutos. Los scripts 004 (corregido), 005 y 006 están aplicados desde el 25/12/2026 (primer administrador y permisos de la aplicación).

## 1. Qué resuelve

GP Comercial será una aplicación web independiente de RutasGP y de la APK de conductores. Cada vendedor verá exclusivamente la cartera que tiene asignada actualmente en el ERP. Podrá verificar direcciones, marcar el punto exacto de entrega, adjuntar fotografías y actualizar contactos, teléfonos y correos.

El cliente tendrá un correlativo permanente propio de GP Comercial. El identificador `Id_Analit` del ERP será una clave interna de integración: no se mostrará al vendedor. Los clientes se listarán por nombre en orden alfabético, con el correlativo como criterio de desempate. No se renumerarán cuando ingrese un cliente nuevo.

Distribución consumirá los puntos de entrega confirmados desde RutasGP y será responsable de crear las geocercas. Los vendedores no crearán polígonos ni geocercas. El ingreso de pedidos se incorporará en una etapa posterior dentro de GP Comercial.

## 2. Tecnologías

Base tecnológica comprobada en las ramas `feat/despacho-app` y `feat/geocercas-master-detail` de RutasGP. Se mantendrán versiones compatibles con los proyectos actuales, fijadas mediante `package-lock.json`.

### Stack de GP Comercial

| Capa | Lenguaje | Tecnología y decisión |
| --- | --- | --- |
| Frontend | TypeScript 5.9, TSX, HTML y SCSS | React 18.3, Vite 7, PrimeReact 10.9, PrimeIcons 7, Sass y React Router DOM 7. |
| Backend | TypeScript 5.9 | Node.js 22 (versión de referencia del despliegue de RutasGP), NestJS 11 y adaptador Fastify. |
| API | HTTP/HTTPS, JSON y multipart/form-data | REST de NestJS sobre Fastify; contrato OpenAPI con Swagger. Las fotos se reciben como archivos, no codificadas en JSON. |
| Acceso a datos | TypeScript y T-SQL | `mssql` 12.x y `msnodesqlv8` 6.2.x, utilizando Microsoft ODBC Driver 17, según el entorno actual de RutasGP. Consultas parametrizadas y procedimientos almacenados. |
| Base comercial | T-SQL | SQL Server 2014, `DB_GP_Comercial`. Tablas, vistas, índices, restricciones, procedimientos y SQL Server Agent. No introducir sintaxis posterior a SQL Server 2014. |
| Integración ERP | T-SQL | SQL Server 2022, base operativa del ERP, mediante Linked Server y OPENQUERY de solo lectura. Sin modificación de tablas ERP. Comprobar el alias real del servidor vinculado. |
| Cartografía | TypeScript | Google Maps JavaScript API, `@googlemaps/js-api-loader` y servicio de búsqueda de direcciones/lugares de Google. Marcador editable. |
| Geolocalización | JavaScript/TypeScript | Geolocation API del navegador, mediante permiso informado al guardar. No se utiliza para vigilancia continua. |
| Fotografías | TypeScript | Multipart de Fastify, Sharp para validar y normalizar imágenes; almacenamiento privado en disco y metadatos en SQL Server. |
| PWA | TypeScript/JavaScript y JSON | Web App Manifest y service worker con alcance exclusivo del portal. Instalable. Abre sin internet y guarda en el equipo (IndexedDB) ubicación, fotos y contactos; se suben solos al volver la conexión, sin duplicar. |
| Autenticación | TypeScript | NestJS Guards, cookies de sesión HttpOnly/Secure/SameSite, sesión persistida y revocable en SQL Server. Usuario del ERP comprobado por SQL Server, o Google. |
| Tiempo real | TypeScript | WebSocket en `/api/tiempo-real`, con la misma sesión: avisos con sonido, conexión y cierre remoto. |
| Auditoría | TypeScript y T-SQL | Historial versionado de puntos y contactos; eventos de acceso y modificaciones; logs de aplicación estructurados sin contraseñas ni datos sensibles innecesarios. |
| Pruebas | TypeScript | Node test runner con `tsx`, `npm run typecheck` y `npm test`, siguiendo RutasGP. Pruebas de integración y autorización por cartera. |
| Infraestructura | PowerShell | Windows Server, IIS como proxy inverso HTTPS y servicio Node.js de Windows independiente. Confirmar versión del Windows Server de aplicaciones y configuración real de IIS. |
| Versionamiento | Git | GitHub, repositorio propio propuesto `gp-comercial`, cambios SQL numerados y revisados, archivo de dependencias bloqueado. |

**Aclaraciones:**

- `main` de RutasGP aún declara Express; las ramas consultadas de despacho y geocercas ya utilizan Fastify. Se selecciona Fastify para mantener coherencia con esa evolución; debe comprobarse la rama efectivamente desplegada.
- El portal de vendedores utilizará Google Maps. MapLibre continúa siendo parte de RutasGP donde se requiera, pero no se instalará en GP Comercial solamente por estar en el otro repositorio.
- SQL Server no es un lenguaje: el lenguaje de consultas y procedimientos es T-SQL. Node.js es el entorno de ejecución, NestJS el framework de backend y Fastify su adaptador HTTP. REST es el estilo de API; OpenAPI/Swagger documenta su contrato.
- No se incorporan Redis, microservicios, Docker ni Kubernetes por defecto. Tampoco se incorpora Python/FastAPI: el componente de ML de la tesis queda fuera del portal.

### Sistemas relacionados que permanecen independientes

| Sistema | Tecnología | Responsabilidad |
| --- | --- | --- |
| RutasGP | React, TypeScript, Vite, PrimeReact, SCSS; NestJS/Fastify en ramas recientes; SQL Server; Google Maps y MapLibre según módulo. | Monitoreo, despacho, geocercas y distribución. |
| GP Rutas (APK) | Kotlin, Android SDK, Jetpack Compose/Material 3, recursos XML y Gradle; almacenamiento SQLite según el diseño del proyecto. | Navegación y operación de conductores, entrega y evidencias. No se modifica en la primera fase de GP Comercial. |
| ERP | Visual Basic y SQL Server 2022 según infraestructura indicada. | Fuente maestra de clientes y carteras. No se cambia su aplicación ni su esquema. |

## 3. Arquitectura de despliegue

GP Comercial tendrá su propio frontend, URL, autenticación y menú. Su backend NestJS también es independiente de RutasGP, para aislar los permisos comerciales, los pedidos futuros y el despliegue; no requiere un servidor físico adicional. No crear un microservicio por módulo.

```text
Vendedor / supervisor / administrador
    -> HTTPS / IIS
    -> GP Comercial (React PWA)
    -> API GP Comercial (NestJS + Fastify)
    -> DB_GP_Comercial (SQL Server 2014)
               ↑
ERP (SQL Server 2022, lectura) -> SQL Agent cada 5 min

RutasGP -> API autorizada de puntos de entrega confirmados
        -> creación y administración de geocercas
GP Rutas APK -> API de RutasGP (flujo de conductores existente)
```

El servicio comercial puede compartir el host físico de RutasGP y las prácticas de desarrollo, pero no debe reutilizar el token compartido de la aplicación logística. La administración (personas, avance y auditoría) está dentro de GP Comercial.

## 4. Arquitectura de software, principios y patrones

Monolito modular dentro de GP Comercial; separación por dominios de negocio. Clean Architecture aplicada de manera pragmática, sin duplicar responsabilidades de NestJS ni introducir capas sin propósito.

| Capa | Contenido |
| --- | --- |
| Dominio | Entidades, estados, reglas de cartera y confirmación, contratos de repositorios. |
| Aplicación | Casos de uso de ingreso, cartera, puntos, contactos, evidencias, auditoría y administración. |
| Infraestructura | Repositorios SQL, almacenamiento privado, proveedor de identidad e integración con RutasGP. |
| Presentación | Controladores REST, DTO, validaciones, guardias; frontend React en su propio proyecto. |

Aplicación de SOLID: responsabilidad única por caso de uso; pedidos como extensión independiente; contratos de repositorios sustituibles; interfaces pequeñas; inyección de dependencias mediante NestJS. Los servicios no ejecutan SQL directamente.

- **Repositorios:** acceso a datos agrupado por dominio.
- **Guardias de autenticación/autorización:** identidad y alcance de cartera comprobados en cada petición.
- **CRUD y versionado:** guardar una revisión nueva; desactivar en vez de eliminar información histórica. Los permisos SQL limitan escrituras directas de la aplicación. Un DBA privilegiado no queda técnicamente impedido por ello.
- **Concurrencia optimista:** comprobar `VersionEsperada` de cada punto/contacto antes de guardar (no confundir con una columna SQL ROWVERSION).
- **PWA:** manifiesto propio y caché limitada a recursos de interfaz; no guardar cartera, fotos, contactos ni respuestas autenticadas en caché compartida. Sin conexión, informar y permitir reintentar cuando vuelva internet.

Módulos iniciales: autenticación, cartera, puntos de entrega, evidencias, contactos, auditoría y administración. Pedidos será un módulo separado posterior.

## 5. Seguridad y trazabilidad

### Identidad, permisos y sesiones

| Funcionalidad | Situación y control |
| --- | --- |
| Ingreso | Usuario y contraseña del ERP, comprobados dentro de SQL Server contra una huella con sal (la contraseña no se guarda), o Google con cuentas dadas de alta. La API no guarda ni registra contraseñas. Cinco fallos bloquean la cuenta 10 minutos. |
| Alta de usuarios | Solo administración: da el acceso y el rol. Las carteras vienen del ERP. |
| Sesión única | Una sesión abierta por persona, garantizada por un índice único. Entrar en otro equipo cierra la anterior, previa confirmación. Dura 12 horas como máximo. |
| Inactividad y revocación administrativa | Se cierra tras 4 horas sin uso, y al instante si el administrador quita el acceso. |
| Ubicación al ingresar | Obligatoria: sin ella el servidor rechaza el ingreso y queda registrado. Se pide al ingresar y al guardar, nunca de forma continua. |
| JWT | La cookie lleva un JWT firmado (HS256) solo con el id de la sesión. La persona, su rol y la vigencia se leen de la base en cada petición, por eso se puede revocar al instante. |
| Rutas por rol | La web descarga solo los módulos del rol; una ruta ajena lleva al inicio. Quien decide siempre es el servidor. |
| Cookie | HttpOnly, Secure, SameSite; protección CSRF en operaciones de escritura, expiración y validación de sesión en todas las rutas. |
| Control de acceso | Validación en backend y procedimientos de base. Los administradores ven todas las carteras; cada vendedor solo sus clientes asignados. |
| Límite de peticiones | NestJS Throttler en el portal; especialmente importante para intentos de ingreso, búsqueda y subida de fotos. |
| Google | Si se aplica, restringir cuentas autorizadas y requerir las políticas de verificación en dos pasos de la organización. |

| Acción | Vendedor | Supervisor | Distribución (RutasGP) | Administrador |
| --- | --- | --- | --- | --- |
| Ver clientes | Su cartera | Carteras supervisadas | Puntos necesarios para distribución, mediante integración | Todos |
| Registrar puntos, fotos y contactos | Su cartera | Su alcance | No por defecto | Sí |
| Confirmar punto y evidencia | Sí, su cartera | Sí, su alcance | No en GP Comercial | Sí |
| Validar un punto o pedir corrección | No | Sí, su alcance | Sí | Sí |
| Crear geocercas | No | No en GP Comercial | Sí, en RutasGP | Según permisos de RutasGP |
| Administrar personas y carteras | No | No | No | Sí |
| Consultar auditoría y diferencia de ubicación | No | No por defecto | No | Sí |

Estados del punto: `BORRADOR` → `CONFIRMADO` (exige marcador y al menos una foto) → `VALIDADO` u `OBSERVADO` (con el motivo). Si se edita un punto validado, también si cambian sus fotos, vuelve a `CONFIRMADO`.

La ficha del vendedor tiene tres pestañas independientes (Ubicación, Fotografías, Contactos): cada una se guarda sola. Al guardar la ubicación se pasa a la foto y después a los contactos. Supervisor, distribución y administrador ven todo en una sola ficha de revisión, con «Solicitar corrección», «Aprobar registro» y el historial con el valor anterior de cada cambio (solo supervisor y administrador; la API no lo entrega a vendedor ni a distribución); supervisor y administrador también pueden editar, y queda en el mismo historial.

**Cierre y corrección:** lo que el vendedor guarda (ubicación, cada foto, cada contacto) ya no lo puede cambiar ni quitar. Con la ubicación, la foto y el contacto guardados tampoco agrega fotos ni contactos; otro punto de entrega recibe sus propias fotos y su primer contacto. Al solicitar una corrección se elige el apartado (Ubicación, Fotografías, Contactos) y solo ese se le abre; la ficha entra directo ahí. Lo exige la API, no solo la pantalla. Supervisor y administrador pueden editar siempre. Requiere el script 012: sin él, una corrección abre los tres apartados. La clasificación también se cierra para el vendedor con un punto registrado y su contacto, salvo que falte clasificar o indicar el principal; una corrección no la reabre: la cambian supervisor o administrador.

**Clasificación** (script 009, aplicado el 25/12/2026): directo, tercero o principal. Un principal puede tener varios terceros; un tercero, un solo principal, que debe estar clasificado como principal. Un principal con terceros no cambia de tipo hasta moverlos. El ERP da el valor inicial y lo elegido en el portal manda, sin escribir en el ERP. Un cliente está completo solo si además está clasificado y, si es tercero, tiene su principal.

**Marcador contra dirección:** al llevarlo a más de 20 m, la dirección, el distrito, la provincia y el departamento se actualizan con los del lugar nuevo; no se pisa lo que la persona escribió ni la dirección de la guía. Después, el sistema compara la distancia al punto que dio Google (más de 150 m), el distrito y la calle más cercana. Si algo no cuadra no deja guardar hasta corregirlo o confirmar que el marcador está bien; en ese caso, quien revisa ve el aviso.

### Usuarios, trabajadores y cartera automática

- `UsuariosERP` y `TrabajadoresERP` se copian del ERP cada 5 minutos. Estar en ellas no da acceso: el administrador elige a la persona y le pone su rol.
- Si un cliente cambia de cartera en el ERP (`cod_vende`), pasa solo al vendedor que tiene esa cartera.
- Solo se muestran clientes no anulados en `MA001090` con pedido (`FA001020`) o factura (`FA001010`) sin anular en los últimos 24 meses, o creados en los últimos 90 días. Al resto se le oculta sin borrar nada y vuelve solo si compra. Una cartera sin clientes vigentes no aparece. Lo instala el script 008, aplicado el 25/12/2026.
- El administrador empieza en **Vendedores** (`/`): cuentas con acceso de vendedor o supervisor, y cuentas del ERP de trabajadores vigentes con cargo comercial (ventas, vendedor, comercial) y alguna cartera vigente. Al abrir uno se ven sus carteras y, de cada una, sus clientes.
- **Avance** es por vendedor. Cumple el cliente con todos sus puntos confirmados o validados y con foto; no exige contacto. Una cartera compartida cuenta para cada vendedor que la tiene. «Registró» cuenta cada cliente que cumple para una sola persona: la que subió la primera foto vigente del último de sus puntos en tenerla.
- Las carteras de cada usuario son las que tiene marcadas en el ERP (Administración de Usuarios, «Pedidos - GP»; tabla `MA001023`, `menu_id` PB055008, empresa 003, `alm_codigo` 025 + código). Pueden ser varias, cambian solas en 5 minutos y nadie las elige en el portal. La excepción son las cuentas de Google, que no existen en el ERP. Lo instala el script 007, aplicado el 25/12/2026.
- El ERP deja activas cuentas de personas que ya salieron. Al dar acceso, cada cuenta se enlaza por nombre con su trabajador vigente y las que no lo tienen quedan fuera de la lista; darles acceso exige confirmarlo. Si el trabajador enlazado cesa, su acceso se corta solo.
- En el ERP, `User_Estado` 0 es activo y 1 es inactivo.
- Si la cuenta queda inactiva en el ERP, o el trabajador enlazado cesa, pierde el acceso en la siguiente copia.

### Ubicaciones y evidencias

- El vendedor busca una dirección; selecciona el resultado y el mapa coloca un marcador. Ajusta el punto manualmente hasta el lugar exacto de entrega y lo confirma.
- Registrar coordenada sugerida y coordenada confirmada de manera separada de acuerdo con las condiciones de uso del proveedor de mapas; verificar restricciones de almacenamiento/retención de los resultados de Google antes de implementar.
- Al confirmar: fotografía obligatoria, dirección, coordenada exacta, versión, usuario autenticado y fecha del servidor.
- Mostrar un aviso explícito antes de solicitar ubicación del dispositivo al guardar, con permiso del navegador. Registrar si se capturó, fue denegada o no estuvo disponible.
- La comparación entre la ubicación del dispositivo y el punto de entrega será visible únicamente en auditoría administrativa; no será prueba concluyente de visita ni generará sanciones automáticas. Se registra al ingresar (requisito para entrar) y en cada cambio, con aviso; nunca de manera oculta ni continua. Lo guardado sin conexión conserva la ubicación de ese momento.
- Las fotos se validan, se limitan en tamaño, se comprimen con Sharp a WebP (1280 px, unos 150 KB como máximo habitual), se almacenan de forma privada y se vinculan a la versión mediante una clave opaca y hash SHA-256. Un vendedor no puede reutilizar archivos de otra cartera mediante manipulación de identificadores.
- La web no acepta una foto de un solo color (cámara tapada o apagada).
- Cada foto se analiza con Microsoft Defender y se vuelve a generar antes de guardarse; el archivo original nunca se conserva. Reemplazar una foto crea una versión nueva y conserva la anterior.
- El historial conserva usuario, fecha UTC del servidor, sesión, versión anterior/nueva y evidencias; registrar el resultado de geolocalización del dispositivo al guardar puntos. Definir política de acceso y retención con la empresa y su asesoría legal.

### Módulos de supervisión y administración

- Administrador y supervisor: Inicio del equipo, con cuatro indicadores, los cinco vendedores con más cartera completada en el período, la composición de la cartera por tipo de cliente y la actividad reciente. El supervisor ve lo de las carteras que tiene asignadas.
- Vendedor y distribución: el mismo Inicio con sus datos: cuatro indicadores, su avance del registro, la composición de su cartera, y dos listas breves: «Por atender» y «Mis últimos clientes» (tres). No ven la actividad ni el avance de otros vendedores.
- Las personas del equipo se muestran con su primer apellido y su nombre («Paredes, Carlos»). El nombre completo queda en los Excel y al dar acceso.
- Supervisión: Mapa, Bandeja de revisión y Reportes (entre dos fechas elegidas en un calendario, de un supervisor o una cartera; Excel). Administración: Avance, Usuarios y accesos, Seguridad y auditoría (una sola pantalla: historial, ingresos fallidos, permisos, sesiones y suspendidos) y Sincronización ERP.
- La cuenta (habilitada, suspendida, desactivada) es distinta de la sesión (en línea o no). Suspender requiere el script 010.
- Departamento, provincia y distrito salen del listado del Perú (25, 196 y 1893) que va dentro del sistema, no del ERP. Se completan con Google y se corrigen escribiendo en el mismo campo. La API rechaza un lugar que no exista.
- El buscador da las sugerencias de Google Maps solo al presionar «Buscar» o Enter, nunca al escribir. Las observaciones del punto requieren el script 011.
- En el punto y en el contacto todos los datos son obligatorios, también el horario de visita (días, desde y hasta), salvo las observaciones. La foto del cliente es obligatoria: sin al menos una, la ubicación queda en borrador (no llega a revisión ni cuenta como completa) y no se guardan los contactos. La pantalla marca en rojo lo que falta y la API también lo rechaza.
- Estilo minimalista: texto `#202020`, bordes `#E4E4E4`, elegido `#F1F1F1`, botones transparentes, esquinas de 4 px, sin sombras ni degradados. El color solo indica un estado. Todo sale de `web/src/estilos/_tokens.scss`.
- Todas las listas usan `CampoLista`: se escribe en el mismo campo, sin otro buscador, y abren hacia abajo.
- Cada apartado de un cliente está Registrado, Sin registrar u Observado.

### Controles de infraestructura pendientes de verificación/implementación

- HTTPS en IIS, validación de proxy confiable, CSP compatible con Maps, HSTS cuando corresponda, políticas antimarcos y gestión de CORS.
- Cuentas SQL independientes de aplicación y sincronización, permisos mínimos y ERP de solo lectura a nivel de cuenta y Linked Server.
- Rotar la contraseña de administración SQL que se compartió durante la conversación. No usar `sa` en producción web.
- Restringir las claves de Google por API, origen y cuota según el tipo de clave; no publicar secretos de servidor en el frontend.
- Auditoría de dependencias con `npm audit` y revisión de hallazgos reales; no asumir que los conteos antiguos siguen vigentes.
- Backups de DB_GP_Comercial, archivos de evidencias y configuración segura, con prueba de restauración. Planificar actualización del SQL Server 2014.
- Gestión de secretos fuera de Git y logs sin credenciales, tokens, cookies ni datos personales no necesarios.

## 6. Escalamiento y rendimiento

- Carga inicial comprobada: 3363 clientes y 272 carteras. La tarea de sincronización corre cada 5 minutos.
- Vigilancia: con `ERP_SERVIDOR_ENLAZADO` y alguna pantalla abierta, la API compara cada 10 segundos una huella de los clientes del ERP (solo lectura). Si cambió, adelanta la tarea de copia y avisa a las pantallas por WebSocket. Un cliente que vuelve por una compra nueva espera a la copia de cada 5 minutos.
- Sincronización idempotente por `Id_Analit` mediante SQL Agent. Mantener el correlativo propio y la evidencia aunque se reasigne o inactive un cliente. Registrar errores, impedir ejecuciones simultáneas y no eliminar registros ante una lectura incompleta.
- Paginación y búsqueda mediante el backend y SQL, índices por vendedor, supervisor y nombre. El listado ya va por páginas.
- Cache de datos solo cuando sea compatible con la seguridad de cartera; las consultas autenticadas no se compartirán entre usuarios.
- Fotografías: cuatro fotos de 150 KB por cada uno de los 2829 clientes serían alrededor de 1,7 GB de archivos; el historial de versiones y los respaldos aumentarán el consumo.
- Búsqueda de direcciones por acción explícita del vendedor, sin consultas por cada tecla. El mapa es de referencia: se crea una sola vez por visita y se reutiliza en todas las pantallas (Google cobra cada mapa creado). Las direcciones se consultan solo al buscar o al mover el marcador, y repetir una búsqueda no vuelve a consultar. El punto se obtiene de la búsqueda o del GPS del equipo.
- RutasGP tiene un mecanismo de balanceo en ramas recientes (`API_COPIES`), confirmado en el script de inicio. No asumir que está activo en producción ni trasladarlo automáticamente a GP Comercial.
- Para GP Comercial, empezar con una instancia y medir. Si se replicara la API, las sesiones seguirían centralizadas en SQL Server y el almacenamiento de fotos tendría que permanecer accesible de manera consistente. Varias copias en un único host no ofrecen alta disponibilidad ante la caída de ese host.

## 7. Repositorios, pruebas y mantenimiento

- Un repositorio con workspaces `web/` y `api/`, siguiendo la estructura de RutasGP, documentación en `docs/` y reglas en `CLAUDE.md` o `AGENTS.md`.
- Cambios de base con scripts numerados y repetibles en `database/`: 001 tablas, 002 sincronización, 003 tarea, 004 usuarios y trabajadores del ERP, 005 primer administrador, 006 permisos, 007 carteras, 008 clientes con movimiento, 009 clasificación y ubicación, 010 suspensión, 011 observaciones del punto, 012 apartados por corregir, 013 tipo «Foto del cliente», 014 consumo de Google Maps.
- Uso de Git, revisión de cambios y archivo bloqueado de dependencias. No publicar archivos `.env` ni secretos.
- `npm ci`, `npm run typecheck`, `npm test` y `npm run build` antes de publicar.
- Pruebas críticas: un vendedor no ve clientes de otro, reasignación ERP modifica el acceso, guardado de puntos y fotos correcto, conflicto de revisión concurrente, revocación de sesión anterior y recuperación ante fallo de sincronización.
- Documentación de API con Swagger/OpenAPI. Manual de vendedor, supervisor y administrador al entregar.

## 8. Etapas

1. Base, carga inicial y sincronización: **hecho**.
2. API, portal del vendedor y administración: **hecho y probado en local**.
3. Publicar en el servidor: ver [DESPLIEGUE.md](DESPLIEGUE.md).
4. Piloto con uno o dos vendedores; revisar la calidad de ubicaciones y contactos.
5. Llevar los puntos confirmados al módulo Geocercas de RutasGP.
6. Ingreso de pedidos en el mismo portal.
