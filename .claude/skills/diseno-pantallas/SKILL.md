---
name: diseno-pantallas
description: Reglas de diseño y verificación visual para las pantallas web de GP Comercial (React + PrimeReact + SCSS). Úsala antes de crear o rediseñar una pantalla, un panel, una tabla, tarjetas, filtros o formularios en web/src, y antes de dar por terminado un cambio visual.
---

# Diseño de pantallas de GP Comercial

Lo usan vendedores en la calle, con celular, y supervisores y administradores en computadora, con datos reales del ERP
(nombres largos, miles de clientes). El diseño prioriza **leer rápido y no equivocarse**, no la decoración.
Adaptada de la skill de RutasGP: el estilo es distinto y no se mezclan.

## 1. Estructura

- `web/src/compartido/plantilla/`: `Plantilla.tsx` y `BarraLateral.tsx` (264 px, 76 px contraída). El menú se contrae tocando el logo.
- Cada módulo usa **todo el ancho**: nada de `max-width` ni contenido centrado en una columna.
- Antes de crear una pieza, buscarla: `web/src/estilos/_piezas.scss` (`.modulo`, `.rejilla`, `.indicadores`, `.pildora`, `.flotante`, `.seccion`),
  `compartido/plantilla/` (`Buscar`, `Estados`, `Paginas`, `VentanaFlotante`, `BotonExcel`) y `compartido/formulario/` (`Campo`, `CampoLista`).
- Mapas con Google Maps (`compartido/mapas/`), que se carga al abrirlo. Sin MapLibre.

## 2. Estilo

- Todo color, borde y radio sale de `web/src/estilos/_tokens.scss`. No escribir valores sueltos.
- Minimalista: bordes finos, esquinas de 4 px (`$radius`), sin sombras, degradados ni colores de adorno.
- Botones transparentes, también el principal, que se distingue por el peso de la letra. El peligroso, por su texto en `$error`.
- Lo elegido (navegación, pestaña, fila) va con `$activo`; el paso del puntero, con `$soft`.
- El color solo indica un estado y va en el texto, siempre con su ícono o palabra: `$listo`, `$pendiente`, `$revision`, `$error` (clase `.marca`).
- Íconos: PrimeIcons. Números con `font-variant-numeric: tabular-nums`, alineados a la derecha en las tablas.

## 3. Contenido

- Identificar al cliente por su nombre y documento. El `Id_Analit` del ERP nunca se muestra.
- La distancia entre el equipo y el punto se ve solo en Auditoría.
- Si falta un dato, un texto gris («Sin supervisor»), nunca un hueco.
- Los nombres no se cortan en las listas: pasan a otra línea. Nunca empujan columnas.
- Textos en español, con tildes y concordancia («1 cliente», «3 clientes»).
- En los formularios se marca en rojo lo que falta; lo opcional lo dice.

## 4. Distribución

- **Computadora:** tabla compacta (`.rejilla`). **Celular (≤ 767 px):** cada fila pasa a tarjeta. Nunca desplazamiento horizontal de la página.
- En pantallas anchas las listas se reparten en columnas.
- Las listas para elegir usan `CampoLista`: se escribe en el mismo campo, sin otro buscador, y abren hacia abajo.
- La acción principal queda siempre visible en el celular. Controles de 44 px o más y campos con letra de 16 px.
- Listas con scroll: en `grid`, `grid-auto-rows: max-content`; en `flex` de columna, `flex-shrink: 0` en los hijos. Si no, se aplastan.
- Lo que hay que atender va arriba.

## 5. Accesibilidad mínima

- Controles con `<label>` o `aria-label`. Pestañas con `role="tab"` y `aria-selected`; lo que despliega, con `aria-expanded`.
- Carga y actualización con `role="status"`. Foco visible y contraste suficiente.

## 6. Antes de entregar

1. Probar con datos simulados **realistas y extremos**: nombres muy largos, clientes sin punto, sin foto o sin contacto, observados, y 60 o más filas.
   Una API simulada en el puerto 3100 sirve (Vite, en el 5174, reenvía `/api` ahí). **No probar guardados contra la base real.**
2. Revisar a **1600×900**, **1280×800** y **375×812**: sin scroll horizontal (`document.documentElement.scrollWidth === innerWidth`),
   la acción principal visible y ninguna fila aplastada.
3. Probar la acción principal de punta a punta, también sin conexión si la pantalla lo permite.
4. `npm run typecheck`, `npm test` y `npm run build` en verde.
5. Entregar capturas de computadora y celular, y decir qué falta validar con datos reales.
6. No publicar ni cambiar SQL, roles o accesos por un cambio de diseño.
