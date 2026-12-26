---
name: sql-server-specialist
description: Reglas de T-SQL para GP Comercial, compatibles con SQL Server 2014 y con lectura del ERP en SQL Server 2022. Úsala al escribir o revisar scripts de database/, procedimientos, vistas, índices, la sincronización o consultas en repositorios/.
---

# SQL Server en GP Comercial

## Compatibilidad con 2014

No existen: `STRING_AGG`, `STRING_SPLIT`, `TRIM`, `CONCAT_WS`, `OPENJSON`, `JSON_VALUE`, `ISJSON`, `DROP ... IF EXISTS`,
`CREATE OR ALTER`, `DATEDIFF_BIG`, `AT TIME ZONE`, tablas temporales de sistema ni seguridad por filas.
Usar `FOR XML PATH`, `LTRIM(RTRIM())`, `IF OBJECT_ID(...) IS NULL` y crear vacío + `ALTER`.
La prueba local en una versión más nueva **no** detecta esto: revisar a mano.

## Scripts

- `database/NNN_descripcion.sql`, repetible, con cabecera que diga qué hace y qué requiere.
- `SET ANSI_NULLS ON; SET QUOTED_IDENTIFIER ON;` al inicio: hay índices filtrados y sin esto fallan los `INSERT` (error 1934).
- Procedimientos: `SET NOCOUNT ON; SET XACT_ABORT ON;` y `THROW` con un mensaje en español.
- Un dato que cambia por servidor se declara arriba, vacío, y el script falla con un mensaje claro si no se completa.

## Consultas desde la API

- Siempre `peticion.input(...)`. Al texto SQL solo entran fragmentos fijos del código.
- No nombrar parámetros `p1`, `p2`…: el controlador los usa y chocan.
- Dato e historial en la misma transacción (`TransaccionCambios`). Comparar `version_fila` antes de guardar.
- Fechas en UTC (`sysutcdatetime()`); la web las muestra en hora local.
- Paginar con `OFFSET/FETCH` y un orden único: nombre y luego id.

## ERP

- Solo lectura, por `OPENQUERY`, filtrando en el origen y trayendo solo las columnas necesarias.
- Copiar a una tabla temporal y comparar aquí. Nunca una transacción abierta mientras responde el ERP.
- La intercalación puede ser distinta entre bases: usar `COLLATE DATABASE_DEFAULT` al comparar textos.

## Rendimiento y permisos

- Mirar el plan con datos reales antes de crear un índice. Un índice nuevo debe responder a una consulta concreta.
- La cuenta de la aplicación usa el rol `app_gp_comercial`: sin `DELETE`, sin DDL, historial solo `INSERT`. Nunca `sa`.
