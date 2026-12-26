-- 010: distingue «suspendido» (temporal) de «desactivado» entre las personas sin acceso.
-- Se puede ejecutar más de una vez. No borra ni cambia a nadie.
USE DB_GP_Comercial;
GO
SET NOCOUNT ON;
GO
IF COL_LENGTH(N'dbo.Usuarios', N'suspendido') IS NULL
    ALTER TABLE dbo.Usuarios ADD suspendido bit NOT NULL CONSTRAINT DF_Usuarios_Suspendido DEFAULT 0;
GO
-- Comprobación
SELECT CASE WHEN activo = 1 THEN 'HABILITADO' WHEN suspendido = 1 THEN 'SUSPENDIDO' ELSE 'DESACTIVADO' END AS estado, COUNT(*) AS personas
FROM dbo.Usuarios GROUP BY CASE WHEN activo = 1 THEN 'HABILITADO' WHEN suspendido = 1 THEN 'SUSPENDIDO' ELSE 'DESACTIVADO' END;
GO
