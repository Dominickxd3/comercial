/*
  009 - Clasificación del cliente, evaluación del punto y fotos de referencia. Requiere 001 y 006.
  Si se repite 001, ejecutar después este script: cambia la vista vw_ClientesCartera.

  - ClienteClasificacion: directo, tercero o principal, según el portal. Sin fila, vale la del ERP.
    Un principal puede tener varios terceros; un tercero tiene un solo principal.
  - PuntosEntrega: dirección que Google da en el lugar del marcador, para compararla con la que se buscó.
  - Un cliente está completo si además está clasificado y, si es tercero, tiene su principal.

  No toca el ERP. Compatible con SQL Server 2014. Se puede ejecutar más de una vez.
*/
SET NOCOUNT ON;
USE DB_GP_Comercial;
GO
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO
IF OBJECT_ID(N'dbo.ClienteClasificacion', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.ClienteClasificacion (
        id_cliente int NOT NULL CONSTRAINT PK_ClienteClasificacion PRIMARY KEY
            CONSTRAINT FK_ClienteClasificacion_Cliente REFERENCES dbo.ClientesERP (id_cliente),
        tipo varchar(10) NOT NULL,
        -- NULL en un tercero = todavía no se sabe cuál es su principal
        id_principal int NULL CONSTRAINT FK_ClienteClasificacion_Principal REFERENCES dbo.ClientesERP (id_cliente),
        modificado_por int NOT NULL CONSTRAINT FK_ClienteClasificacion_Editor REFERENCES dbo.Usuarios (id_usuario),
        modificado_utc datetime2(3) NOT NULL CONSTRAINT DF_ClienteClasificacion_Modificado DEFAULT sysutcdatetime(),
        CONSTRAINT CK_ClienteClasificacion_Tipo CHECK (tipo IN ('DIRECTO', 'TERCERO', 'PRINCIPAL')),
        CONSTRAINT CK_ClienteClasificacion_Principal CHECK (id_principal IS NULL OR (tipo = 'TERCERO' AND id_principal <> id_cliente))
    );
    CREATE INDEX IX_ClienteClasificacion_Principal ON dbo.ClienteClasificacion (id_principal) WHERE id_principal IS NOT NULL;
END;
GO
IF COL_LENGTH(N'dbo.PuntosEntrega', N'direccion_marcador') IS NULL
    ALTER TABLE dbo.PuntosEntrega ADD direccion_marcador nvarchar(250) NULL, distrito_marcador nvarchar(60) NULL;
GO
IF OBJECT_ID(N'dbo.CK_Fotos_Tipo', N'C') IS NOT NULL
    ALTER TABLE dbo.Fotos DROP CONSTRAINT CK_Fotos_Tipo;
GO
ALTER TABLE dbo.Fotos ADD CONSTRAINT CK_Fotos_Tipo CHECK (tipo IN ('FACHADA', 'ACCESO', 'REFERENCIA', 'INTERIOR', 'OTRA'));
GO

/* ---------- Qué le falta a cada cliente ---------- */

-- Una fila por cliente activo. Ubicación, fotos y contacto se registran por separado, en cualquier orden.
ALTER VIEW dbo.vw_ClientesCartera AS
SELECT c.id_cliente, c.id_cliente_erp, c.codigo, c.nombre, c.ruc, c.cod_vendedor, v.nombre AS cartera,
       c.cod_supervisor, s.nombre AS supervisor, e.tipo,
       CAST(CASE WHEN x.id_cliente IS NULL THEN 0 ELSE 1 END AS bit) AS clasificado_portal,
       r.id_cliente AS id_principal, r.nombre AS principal,
       p.puntos, f.fotos, k.contactos,
       CAST(CASE WHEN c.carga_inicial = 0 AND p.listos = 0 THEN 1 ELSE 0 END AS bit) AS es_nuevo,
       CAST(CASE WHEN p.puntos = 0 OR p.sin_lugar > 0 THEN 1 ELSE 0 END AS bit) AS sin_punto,
       -- Ya tiene lugar y foto, pero sigue en borrador
       CAST(CASE WHEN p.borradores > p.sin_lugar AND f.puntos_sin_foto = 0 THEN 1 ELSE 0 END AS bit) AS por_confirmar,
       CAST(CASE WHEN p.observados > 0 THEN 1 ELSE 0 END AS bit) AS observado,
       CAST(CASE WHEN p.puntos = 0 OR f.puntos_sin_foto > 0 THEN 1 ELSE 0 END AS bit) AS sin_foto,
       CAST(CASE WHEN k.contactos = 0 THEN 1 ELSE 0 END AS bit) AS sin_contacto,
       CAST(CASE WHEN e.tipo = 'TERCERO' AND r.id_cliente IS NULL THEN 1 ELSE 0 END AS bit) AS sin_principal,
       -- Completo: clasificado, todos sus puntos confirmados o validados, con foto, y al menos un contacto
       CAST(CASE WHEN p.puntos > 0 AND p.listos = p.puntos AND f.puntos_sin_foto = 0 AND k.contactos > 0
                 AND e.tipo <> 'SIN_CLASIFICAR' AND (e.tipo <> 'TERCERO' OR r.id_cliente IS NOT NULL)
            THEN 1 ELSE 0 END AS bit) AS completo,
       h.ultimo_cambio_utc
FROM dbo.ClientesERP c
LEFT JOIN dbo.CarterasERP v ON v.cod_cartera = c.cod_vendedor
LEFT JOIN dbo.CarterasERP s ON s.cod_cartera = c.cod_supervisor
LEFT JOIN dbo.ClienteClasificacion x ON x.id_cliente = c.id_cliente
-- COALESCE y no ISNULL: ISNULL recortaría 'SIN_CLASIFICAR' al largo de x.tipo
CROSS APPLY (SELECT COALESCE(x.tipo, CASE c.tipo_codigo WHEN '210001' THEN 'DIRECTO' WHEN '210002' THEN 'TERCERO'
    WHEN '210003' THEN 'PRINCIPAL' WHEN '210004' THEN 'OTRO' ELSE 'SIN_CLASIFICAR' END) AS tipo) e
-- El principal que se eligió en el portal o, si no se ha tocado, el del ERP. Solo vale si de verdad es un principal vigente.
LEFT JOIN dbo.ClientesERP t ON t.id_cliente_erp = c.id_titular_erp AND x.id_cliente IS NULL
LEFT JOIN dbo.ClientesERP r ON r.id_cliente = ISNULL(x.id_principal, t.id_cliente) AND e.tipo = 'TERCERO'
    AND r.activo = 1 AND r.id_cliente <> c.id_cliente
    AND ISNULL((SELECT y.tipo FROM dbo.ClienteClasificacion y WHERE y.id_cliente = r.id_cliente),
        CASE r.tipo_codigo WHEN '210003' THEN 'PRINCIPAL' ELSE '' END) = 'PRINCIPAL'
CROSS APPLY (
    SELECT COUNT(*) AS puntos,
           ISNULL(SUM(CASE WHEN estado IN ('CONFIRMADO', 'VALIDADO') THEN 1 ELSE 0 END), 0) AS listos,
           ISNULL(SUM(CASE WHEN estado = 'BORRADOR' THEN 1 ELSE 0 END), 0) AS borradores,
           ISNULL(SUM(CASE WHEN latitud IS NULL THEN 1 ELSE 0 END), 0) AS sin_lugar,
           ISNULL(SUM(CASE WHEN estado = 'OBSERVADO' THEN 1 ELSE 0 END), 0) AS observados
    FROM dbo.PuntosEntrega WHERE id_cliente = c.id_cliente AND activo = 1) p
CROSS APPLY (
    SELECT ISNULL(SUM(z.n), 0) AS fotos, ISNULL(SUM(CASE WHEN z.n = 0 THEN 1 ELSE 0 END), 0) AS puntos_sin_foto
    FROM dbo.PuntosEntrega q
    CROSS APPLY (SELECT COUNT(*) AS n FROM dbo.Fotos WHERE id_punto = q.id_punto AND activo = 1) z
    WHERE q.id_cliente = c.id_cliente AND q.activo = 1) f
CROSS APPLY (SELECT COUNT(*) AS contactos FROM dbo.Contactos WHERE id_cliente = c.id_cliente AND activo = 1) k
CROSS APPLY (SELECT MAX(fecha_utc) AS ultimo_cambio_utc FROM dbo.Historial WHERE id_cliente = c.id_cliente) h
WHERE c.activo = 1;
GO
GRANT INSERT, UPDATE ON dbo.ClienteClasificacion TO app_gp_comercial;
GO

-- Comprobación
SELECT tipo, COUNT(*) AS clientes, SUM(CAST(sin_principal AS int)) AS sin_principal FROM dbo.vw_ClientesCartera GROUP BY tipo ORDER BY tipo;
GO
