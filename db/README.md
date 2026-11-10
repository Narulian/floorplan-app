# Base de datos

## Motor y ORM

La decisión actual del equipo es usar **MySQL**, con acceso desde la API mediante **Prisma ORM**. Se eligió porque FSUni tiene experiencia previa con MySQL y se enfocará en la capa de datos. DataGrip de JetBrains es el cliente visual elegido para conectarse e inspeccionar la base de datos; no es el motor, servidor ni proveedor de hosting.

Esta decisión cambia la arquitectura establecida en la propuesta comercial del Hito 1, que especificaba PostgreSQL en Azure Database for PostgreSQL. La justificación del cambio debe quedar reflejada en los documentos y en la tabla de trazabilidad del Hito 2. El proveedor/servidor MySQL todavía está por definir.

El esquema Prisma vigente está en [`apps/api/prisma/schema.prisma`](../apps/api/prisma/schema.prisma) e incluye `Project` y `Plan`. El cliente de Prisma se genera con `pnpm db:generate`.

## Estado de los entregables

La carpeta todavía no contiene scripts SQL ni migraciones: `/db` es actualmente un marcador de posición. Para cumplir la entrega del Hito 2, agrega aquí las migraciones versionadas de Prisma y cualquier script de creación requerido por la pauta. No declares completada la persistencia hasta que la API lea y escriba datos en MySQL y ese flujo se haya probado.

El servidor MySQL y su conexión desde la API siguen pendientes. DataGrip puede utilizarse para conectarse al servidor local o remoto; no instala ni ejecuta el servidor de base de datos.

## Credenciales

La cadena de conexión MySQL se configura mediante `DATABASE_URL` en el entorno local y en el entorno de despliegue, por ejemplo `mysql://USER:PASSWORD@HOST:3306/DATABASE`. Codifica los caracteres reservados de usuario o contraseña según el formato URL. Mantén secretos fuera del código, Git, documentación y ejemplos. El archivo raíz `.env.example` contiene valores ficticios: reemplázalos solo en `.env` local, que no debe versionarse. No compartas cadenas de conexión reales en reportes o capturas.
