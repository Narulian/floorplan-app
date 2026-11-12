# Base de datos

## Motor y ORM

La decisión actual del equipo es usar **MySQL**, con acceso desde la API mediante **Prisma ORM**. Se eligió porque FSUni tiene experiencia previa con MySQL y se enfocará en la capa de datos. **DataGrip** de JetBrains es el cliente visual elegido para conectarse e inspeccionar la base de datos; no es el motor, servidor ni proveedor de hosting.

Esta decisión cambia la arquitectura establecida en la propuesta comercial del Hito 1, que especificaba PostgreSQL en Azure Database for PostgreSQL. La justificación del cambio debe quedar reflejada en los documentos y en la tabla de trazabilidad del Hito 2. El proveedor/servidor MySQL todavía está por definir.

## Entregables versionados

| Archivo | Para qué sirve |
|---|---|
| [`apps/api/prisma/schema.prisma`](../apps/api/prisma/schema.prisma) | Modelo canónico de Prisma (`User`, `Project`, `Plan`). |
| [`apps/api/prisma/migrations/20261110120000_init_users_projects/migration.sql`](../apps/api/prisma/migrations/20261110120000_init_users_projects/migration.sql) | Migración inicial que usa `prisma migrate deploy`. |
| [`db/init.sql`](init.sql) | Copia del DDL para ejecutar manualmente desde DataGrip en una base vacía. |

`db/init.sql` y la migración de Prisma contienen el mismo esquema. Si cambias el modelo, actualiza el `schema.prisma`, genera una nueva migración y sincroniza el script manual; no edites solo uno de los dos.

## Requisito previo: un servidor MySQL

DataGrip **no crea ni aloja el servidor**. Antes de conectarte necesitas una instancia MySQL accesible:

- **Local:** MySQL Community Server 8.0 u 8.4 LTS instalado en tu equipo.
- **Remoto:** un servicio MySQL administrado (por ejemplo, Azure Database for MySQL) o un servidor de desarrollo autorizado por el equipo.

Anota el host, puerto, usuario y contraseña. No los escribas en el repositorio.

## Ruta A — Crear la base desde DataGrip

1. Abre DataGrip y crea un origen de datos: **File → New → Data Source → MySQL**.
2. Completa **Host**, **Port** (`3306` por defecto), **User** y **Password**. Deja **Database** vacío para poder ejecutar el `CREATE DATABASE`.
3. Pulsa **Test Connection**. Si DataGrip pide descargar el driver de MySQL, acepta.
4. Abre [`db/init.sql`](init.sql) en el editor SQL.
5. Selecciona el origen de datos MySQL y ejecuta el script completo.
6. Actualiza el esquema en el panel **Database Explorer**. Deben aparecer las tablas `User`, `Project` y `Plan` dentro de la base `floorplan`.

El script crea la base con `utf8mb4` y `utf8mb4_unicode_ci`, que admiten tildes y caracteres fuera del inglés.

### Crear un usuario de aplicación (opcional, recomendado)

No uses `root` para la API. En el servidor MySQL puedes crear un usuario dedicado y darle permisos solo sobre la base del proyecto:

```sql
CREATE USER 'floorplan_app'@'localhost' IDENTIFIED BY '<contraseña-local>';
GRANT ALL PRIVILEGES ON floorplan.* TO 'floorplan_app'@'localhost';
FLUSH PRIVILEGES;
```

Para un servidor remoto, cambia `'localhost'` por el origen permitido y usa una contraseña distinta. En producción, restringe los permisos a los que realmente necesita la aplicación.

## Ruta B — Crear la base con Prisma Migrate

Usa esta ruta si prefieres que Prisma registre y aplique las migraciones. **No ejecutes `db/init.sql` antes**, porque las tablas ya existirían y Prisma detectaría un esquema no registrado.

1. Crea solo la base vacía en MySQL:

   ```sql
   CREATE DATABASE `floorplan`
       CHARACTER SET utf8mb4
       COLLATE utf8mb4_unicode_ci;
   ```

2. Crea `apps/api/.env` (archivo local, ignorado por Git) con la cadena de conexión:

   ```dotenv
   DATABASE_URL="mysql://floorplan_app:CONTRASEÑA@localhost:3306/floorplan"
   ```

   Prisma carga `.env` desde el directorio de `apps/api`. No uses el `.env.example` como archivo real ni subas credenciales.

3. Aplica la migración y genera el cliente:

   ```powershell
   pnpm db:migrate
   pnpm db:generate
   ```

   `pnpm db:migrate` ejecuta `prisma migrate deploy`, que aplica las migraciones versionadas sin borrar datos. `pnpm db:migrate:dev` queda disponible para desarrollo, pero crea una base shadow y requiere permisos adicionales.

### Si ya ejecutaste `db/init.sql` manualmente

No vuelvas a ejecutar la migración. Regístrala como aplicada para que Prisma no intente crear las tablas otra vez:

```powershell
pnpm --filter api exec prisma migrate resolve --applied 20261110120000_init_users_projects
```

Después puedes usar `pnpm db:generate` con normalidad.

## Modelo de datos

| Tabla | Campos principales | Regla |
|---|---|---|
| `User` | `id`, `email` único, `passwordHash`, `displayName`, fechas | La contraseña se guarda solo como hash (bcrypt/argon2), nunca en texto plano. |
| `Project` | `id`, `userId`, `name`, fechas | Cada proyecto pertenece a un único usuario. `userId` tiene índice junto a `updatedAt`. |
| `Plan` | `id`, `projectId`, `name`, `data` JSON, fechas | El contenido del plano vive en `data`; la propiedad se hereda del proyecto. |

Las relaciones usan `ON DELETE CASCADE`: al borrar un usuario se borran sus proyectos y, al borrar un proyecto, sus planes.

## Aislamiento entre usuarios

El esquema por sí solo no impide que una consulta mal escrita lea datos de otro usuario. La capa de servicios debe aplicar siempre el `userId` de la sesión:

- Listar: `prisma.project.findMany({ where: { userId: session.userId } })`.
- Abrir o modificar: `prisma.project.findFirst({ where: { id, userId: session.userId } })`.
- Planes: verificar `project.userId` antes de leer o escribir, por ejemplo con `where: { id, project: { userId: session.userId } }`.
- Si el recurso no pertenece al usuario, responde `404`, no `403`, para no revelar que existe.

Las rutas/controladores no deben consultar Prisma directamente; el filtro se implementa en la capa de acceso a datos o servicios, según la arquitectura del proyecto.

## Verificación en DataGrip o consola MySQL

```sql
USE floorplan;

SHOW TABLES;

DESCRIBE `User`;
DESCRIBE `Project`;
DESCRIBE `Plan`;

SELECT COUNT(*) AS usuarios FROM `User`;
SELECT COUNT(*) AS proyectos FROM `Project`;
SELECT COUNT(*) AS planes FROM `Plan`;
```

Para comprobar el aislamiento con datos de prueba, crea dos usuarios y dos proyectos, y verifica que una consulta con el `userId` del primero no devuelva el proyecto del segundo.

## Credenciales

La cadena de conexión MySQL se configura mediante `DATABASE_URL` en el entorno local y en el entorno de despliegue, por ejemplo `mysql://USER:PASSWORD@HOST:3306/DATABASE`. Codifica los caracteres reservados de usuario o contraseña según el formato URL. Mantén secretos fuera del código, Git, documentación y ejemplos. El archivo raíz `.env.example` contiene valores ficticios: reemplázalos solo en `.env` local, que no debe versionarse. No compartas cadenas de conexión reales en reportes o capturas.

## Estado de verificación

- `prisma validate` y `prisma migrate diff` se ejecutaron correctamente sobre el esquema actual.
- La migración inicial se aplicó a una instancia real de Azure Database for MySQL (12-11-2026): existen las tablas `user`, `project`, `plan` y `_prisma_migrations`, con ambas llaves foráneas activas. Los nombres aparecen en minúsculas porque el servidor usa `lower_case_table_names = 1`.
- La API ya implementa autenticación y CRUD de proyectos y planos. El flujo completo (registro, login, CRUD, aislamiento entre usuarios y borrado en cascada) se ejecutó contra ese servidor con 33 comprobaciones exitosas. Los datos de prueba se eliminaron al terminar.

