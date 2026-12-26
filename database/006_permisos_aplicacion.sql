/*
  006 - Permisos mínimos para la cuenta SQL de la aplicación. Requiere 004.
  La API solo lee la copia del ERP, agrega historial y nunca borra. Crear antes el inicio de sesión
  en SQL Server Management Studio y escribir aquí su nombre (no subirlo a GitHub, tampoco su clave).
  Se puede ejecutar más de una vez.
*/
USE DB_GP_Comercial;
GO
IF DATABASE_PRINCIPAL_ID(N'app_gp_comercial') IS NULL CREATE ROLE app_gp_comercial;
GO
GRANT SELECT ON SCHEMA::dbo TO app_gp_comercial;
GRANT INSERT, UPDATE ON dbo.Usuarios TO app_gp_comercial;
GRANT INSERT, UPDATE ON dbo.UsuarioCarteras TO app_gp_comercial;
GRANT INSERT, UPDATE ON dbo.Sesiones TO app_gp_comercial;
GRANT INSERT, UPDATE ON dbo.PuntosEntrega TO app_gp_comercial;
GRANT INSERT, UPDATE ON dbo.Contactos TO app_gp_comercial;
GRANT INSERT, UPDATE ON dbo.Fotos TO app_gp_comercial;
GRANT INSERT ON dbo.Historial TO app_gp_comercial;
GRANT INSERT ON dbo.Auditoria TO app_gp_comercial;
-- La API bloquea la fila del cliente mientras guarda (UPDLOCK), y eso pide permiso de UPDATE sobre una columna
GRANT UPDATE ON dbo.ClientesERP (actualizado_utc) TO app_gp_comercial;
-- La API comprueba la contraseña con el procedimiento: no puede leer la huella ni el documento de identidad
DENY SELECT ON dbo.UsuariosERP (clave_huella) TO app_gp_comercial;
DENY SELECT ON dbo.TrabajadoresERP (documento) TO app_gp_comercial;
GRANT EXECUTE ON dbo.sp_ComprobarClaveERP TO app_gp_comercial;
GRANT EXECUTE ON dbo.sp_AplicarCarterasERP TO app_gp_comercial;
GO
DECLARE @login sysname = N'';
IF @login = N'' THROW 51005, 'Falta escribir en @login el inicio de sesión de la aplicación.', 1;
DECLARE @orden nvarchar(max) = N'IF DATABASE_PRINCIPAL_ID(N''' + REPLACE(@login, N'''', N'''''') + N''') IS NULL CREATE USER '
    + QUOTENAME(@login) + N' FOR LOGIN ' + QUOTENAME(@login) + N';';
DECLARE @aqui nvarchar(max) = @orden + N' ALTER ROLE app_gp_comercial ADD MEMBER ' + QUOTENAME(@login) + N';';
EXEC (@aqui);
