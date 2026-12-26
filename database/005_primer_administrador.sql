/*
  005 - Primer administrador del portal. Los demás accesos se dan desde la propia web.
  Escribir la cuenta: el usuario del ERP, o el correo si entra con Google. Requiere 004.
*/
USE DB_GP_Comercial;
GO
DECLARE @cuenta varchar(150) = '';
DECLARE @nombre nvarchar(150) = N'';

SET @cuenta = LOWER(LTRIM(RTRIM(@cuenta)));
-- Con usuario del ERP, el nombre se toma de allá
IF @nombre = N'' SELECT @nombre = nombre FROM dbo.UsuariosERP WHERE cuenta = @cuenta;
IF @cuenta = '' OR @nombre = N'' THROW 51004, 'Falta escribir la cuenta (y el nombre, si entra con Google) del administrador, o no existe en el ERP.', 1;

IF @cuenta NOT LIKE '%@%' AND NOT EXISTS (SELECT 1 FROM dbo.UsuariosERP WHERE cuenta = @cuenta AND activo = 1)
    THROW 51008, 'Ese usuario no existe o está inactivo en el ERP.', 1;

IF NOT EXISTS (SELECT 1 FROM dbo.Usuarios WHERE cuenta = @cuenta)
BEGIN
    INSERT INTO dbo.Usuarios (cuenta, nombre, rol, creado_por) VALUES (@cuenta, @nombre, 'ADMIN', N'Script 005');
    INSERT INTO dbo.Auditoria (accion, cuenta, id_usuario, detalle, realizado_por)
    VALUES ('USUARIO_CREADO', @cuenta, SCOPE_IDENTITY(), N'ADMIN', N'Script 005');
END;
SELECT id_usuario, cuenta, nombre, rol, activo FROM dbo.Usuarios WHERE cuenta = @cuenta;
