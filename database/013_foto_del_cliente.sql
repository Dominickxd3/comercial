-- 013: permite el tipo de foto «CLIENTE» (Foto del cliente).
-- Se puede ejecutar más de una vez. No borra ni cambia ninguna foto registrada.
USE DB_GP_Comercial;
GO
SET NOCOUNT ON;
SET XACT_ABORT ON;
GO
IF NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = N'CK_Fotos_Tipo' AND parent_object_id = OBJECT_ID(N'dbo.Fotos') AND definition LIKE N'%CLIENTE%')
BEGIN
    BEGIN TRANSACTION;
    IF OBJECT_ID(N'dbo.CK_Fotos_Tipo', N'C') IS NOT NULL
        ALTER TABLE dbo.Fotos DROP CONSTRAINT CK_Fotos_Tipo;
    ALTER TABLE dbo.Fotos WITH CHECK ADD CONSTRAINT CK_Fotos_Tipo CHECK (tipo IN ('CLIENTE', 'FACHADA', 'ACCESO', 'REFERENCIA', 'INTERIOR', 'OTRA'));
    COMMIT TRANSACTION;
END;
GO
-- Comprobación: debe decir LISTO
SELECT CASE WHEN EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = N'CK_Fotos_Tipo' AND definition LIKE N'%CLIENTE%') THEN 'LISTO' ELSE 'REVISAR' END AS foto_del_cliente;
GO
