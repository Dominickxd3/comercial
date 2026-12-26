# GP Comercial: reglas del proyecto

> Aquí no van IPs, nombres de servidores, rutas internas, usuarios, contraseñas ni claves.

Portal web de los vendedores de Grupo Pecuario. Proyecto independiente de RutasGP y de la app de conductores.
La definición completa está en [docs/DEFINICION_TECNICA.md](docs/DEFINICION_TECNICA.md).

## Arquitectura

- **Monolito modular**: una API (`api/`, NestJS 11 sobre Fastify) y una web (`web/`, React 18, Vite, PrimeReact 10.9 y SCSS).
  No agregar microservicios, Redis, Docker ni MapLibre sin pedirlo.
- **Backend y frontend no se mezclan**: ninguno importa código del otro; se comunican solo por la API REST.
- **API, por dominio** en `api/src/modulos/<modulo>/`. Las dependencias van hacia adentro:
  - `tipos/`: conceptos y contratos (clases abstractas de repositorio). `utilidades/`: reglas puras, con su `*.test.ts` al lado.
  - `servicios/`: casos de uso. **Sin SQL ni HTTP.**
  - `repositorios/`: lo único que conoce SQL Server o el disco.
  - `controladores/`, `guardias/`, `validaciones/`: HTTP, permisos y datos de entrada. **Sin SQL ni reglas de negocio.**
- **Web, por dominio** en `web/src/modulos/<modulo>/`: `paginas/`, `componentes/`, `servicios/`, `utilidades/`. Lo común, en `web/src/compartido/`.

## Reglas

- Carpetas en español, sin ñ, en camelCase. Archivos en kebab-case en la API y PascalCase en los componentes. Textos en español.
- **Ningún `.ts`, `.tsx` o `.scss` pasa de 700 líneas** (lo comprueba `npm test`). Se divide por responsabilidad, no se compacta.
- **Cada módulo usa todo el ancho de la pantalla**: nada de `max-width` ni contenido centrado en una columna. En pantallas anchas las listas se
  reparten en columnas, sin cortar los nombres. El menú lateral se contrae tocando el logo, sin flecha.
- Toda ruta exige sesión salvo `@Publico()`. Todo acceso a un cliente pasa por `CarteraService.exigir` o `exigirEdicion`.
- Todo cambio de datos del cliente usa `TransaccionCambios`: el dato y su historial se guardan juntos.
- No se borra: se marca inactivo. Nunca `DELETE` de historial, auditoría, puntos, contactos o fotos.
- `Id_Analit` del ERP no sale de la base; la web usa el correlativo propio (`id_cliente`).
- El ERP solo se lee. SQL compatible con SQL Server 2014. Scripts numerados y repetibles en `database/`.
- La distancia entre el equipo y el punto se ve solo en Auditoría, nunca en la pantalla del vendedor.
- **No modificar producción, publicar ni hacer push sin autorización expresa.**

## Antes de terminar un cambio

`npm run typecheck`, `npm test` y `npm run build` en verde.

## graphify

El grafo del código está en `graphify-out/`. Se genera en cada PC y no se sube a GitHub. Si no existe: `graphify update .`

- Antes de buscar o abrir archivos para entender el código, usar el grafo: `graphify query "<pregunta>"` para una duda amplia,
  `graphify explain "<concepto>"` para una pieza, `graphify path "<A>" "<B>"` para cómo se relacionan dos y
  `graphify affected "<nombre>"` para saber qué toca un cambio. Después, abrir solo las líneas que señale.
- `graphify-out/GRAPH_REPORT.md` solo para una revisión general de la arquitectura.
- Después de cambiar código, `graphify update .` (local, sin costo de API).
