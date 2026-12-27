-- 014: cuántas consultas a Google Maps hace el portal, por día y por servicio.
-- Se puede ejecutar más de una vez. No cambia ninguna tabla existente.
USE DB_GP_Comercial;
GO
SET NOCOUNT ON;
SET XACT_ABORT ON;
GO
IF OBJECT_ID(N'dbo.ConsumoGoogle', N'U') IS NULL
    CREATE TABLE dbo.ConsumoGoogle (
        dia date NOT NULL, -- Día de Google (hora del Pacífico), que es cuando renueva la cuota
        servicio varchar(12) NOT NULL,
        consultas int NOT NULL CONSTRAINT DF_ConsumoGoogle_Consultas DEFAULT (0),
        rechazadas int NOT NULL CONSTRAINT DF_ConsumoGoogle_Rechazadas DEFAULT (0),
        CONSTRAINT PK_ConsumoGoogle PRIMARY KEY (dia, servicio),
        CONSTRAINT CK_ConsumoGoogle_Servicio CHECK (servicio IN ('MAPA', 'SUGERENCIAS', 'DETALLE', 'TEXTO', 'CERCANAS'))
    );
GO
IF DATABASE_PRINCIPAL_ID(N'app_gp_comercial') IS NOT NULL
    GRANT SELECT, INSERT, UPDATE ON dbo.ConsumoGoogle TO app_gp_comercial;
GO
-- Comprobación: debe decir LISTO
SELECT CASE WHEN OBJECT_ID(N'dbo.ConsumoGoogle', N'U') IS NOT NULL THEN 'LISTO' ELSE 'REVISAR' END AS consumo_google;
GO
