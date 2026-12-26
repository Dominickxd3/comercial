-- 011: observaciones de quien registra el punto de entrega («llamar antes», «entra camión pequeño»).
-- Es distinta de «observacion», que es lo que pide corregir quien revisa.
-- Se puede ejecutar más de una vez. No borra ni cambia nada de lo registrado.
USE DB_GP_Comercial;
GO
SET NOCOUNT ON;
GO
IF COL_LENGTH(N'dbo.PuntosEntrega', N'notas') IS NULL
    ALTER TABLE dbo.PuntosEntrega ADD notas nvarchar(500) NULL;
GO
-- Comprobación: debe decir LISTO
SELECT CASE WHEN COL_LENGTH(N'dbo.PuntosEntrega', N'notas') = 1000 THEN 'LISTO' ELSE 'REVISAR' END AS observaciones;
GO
