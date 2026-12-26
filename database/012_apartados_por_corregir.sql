-- 012: qué apartados se pidió corregir («ubicacion,fotografias,contactos»). Solo esos se le abren al vendedor.
-- NULL en un punto observado significa los tres.
-- Se puede ejecutar más de una vez. No borra ni cambia nada de lo registrado.
USE DB_GP_Comercial;
GO
SET NOCOUNT ON;
GO
IF COL_LENGTH(N'dbo.PuntosEntrega', N'apartados') IS NULL
    ALTER TABLE dbo.PuntosEntrega ADD apartados varchar(40) NULL;
GO
-- Comprobación: debe decir LISTO
SELECT CASE WHEN COL_LENGTH(N'dbo.PuntosEntrega', N'apartados') = 40 THEN 'LISTO' ELSE 'REVISAR' END AS apartados;
GO
