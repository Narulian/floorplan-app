# Base de datos

## Motor, ORM y servidor

La decisión del equipo es usar **MySQL**, con acceso desde la API mediante **Prisma ORM**. Se eligió porque FSUni tiene experiencia previa con MySQL y se enfocará en la capa de datos. **DataGrip** de JetBrains es el cliente visual elegido para conectarse e inspeccionar la base de datos; no es el motor, servidor ni proveedor de hosting.

Esta decisión cambia la arquitectura establecida en la propuesta comercial del Hito 1, que especificaba PostgreSQL en Azure Database for PostgreSQL. La justificación del cambio queda registrada en `docs/bitacora-decisiones.md` (entrada del 2026-11-10) y en la tabla de trazabilidad del documento técnico del Hito 2.

**Servidor de desarrollo.** El proveedor es **Azure Database for MySQL (servidor flexible)**, creado el 12-11-2026 con esta configuración:

| Aspecto | Valor |
|---|---|
| Versión | MySQL 8.4 |
| Nivel y tamaño | Burstable B1ms (1 vCPU, 2 GiB), 20 GiB de almacenamiento |
| Región | Chile Central |
| Respaldos y alta disponibilidad | Respaldos de 7 días, alta disponibilidad desactivada |
| Red | Acceso público con TLS 1.2 obligatorio y firewall por rangos de IP |
| Base de datos | `floorplan`, con `utf8mb4` y `utf8mb4_unicode_ci` |

El nombre del servidor, los rangos de IP autorizados y las credenciales no se escriben en el repositorio. El firewall por rangos es una configuración de desarrollo; antes de un uso productivo debe pasar a red virtual o a IP fijas.

## Entregables versionados

| Archivo | Para qué sirve |
|---|---|
| [`apps/api/prisma/schema.prisma`](../apps/api/prisma/schema.prisma) | Modelo canónico de Prisma (`User`, `Project`, `Plan`, `ShareLink`). |
| [`apps/api/prisma/migrations/20261110120000_init_users_projects/migration.sql`](../apps/api/prisma/migrations/20261110120000_init_users_projects/migration.sql) | Migración inicial que usa `prisma migrate deploy`. Aplicada en Azure el 12-11-2026. |
| [`apps/api/prisma/migrations/20261117120000_add_share_links/migration.sql`](../apps/api/prisma/migrations/20261117120000_add_share_links/migration.sql) | Añade `ShareLink` para los enlaces públicos de solo lectura. Aplicada en Azure el 17-11-2026 tras respaldo. |
| [`db/init.sql`](init.sql) | Copia del DDL de ambas migraciones para ejecutar manualmente desde DataGrip en una base vacía. |

`db/init.sql` y las migraciones de Prisma contienen el mismo esquema. Si cambias el modelo, actualiza el `schema.prisma`, genera una nueva migración y sincroniza el script manual; no edites solo uno de los dos. Si difieren, mandan las migraciones.

## Requisito previo: un servidor MySQL

DataGrip **no crea ni aloja el servidor**. Antes de conectarte necesitas una instancia MySQL accesible. Hay dos opciones:

- **Servidor de desarrollo en Azure** (el del equipo). Es el que usa la demostración. Ver la sección siguiente.
- **Local:** MySQL Community Server 8.0 u 8.4 LTS instalado en tu equipo. Es la alternativa si tu red no tiene acceso al servidor de Azure.

Anota el host, puerto, usuario y contraseña. No los escribas en el repositorio ni los compartas por chat o capturas.

### Acceso al servidor de Azure

1. **Firewall.** El servidor solo acepta conexiones desde los rangos de IP autorizados. Desde otra red (la universidad, otro integrante, la sala de presentación) la conexión falla hasta que se autorice esa IP. Quien administra el servidor debe agregarla en el portal de Azure: servidor MySQL → **Redes** → reglas de firewall (el portal ofrece agregar la IP del cliente actual).
2. **Credenciales.** Pídelas por un canal privado. Se guardan solo en `apps/api/.env` y en `apps/api/local.settings.json`, ambos ignorados por Git.
3. **TLS.** El servidor exige TLS 1.2. Tanto la API como DataGrip deben conectarse con SSL activado.
4. **Costo.** El servidor consume el crédito de Azure for Students mientras esté encendido. Detenlo desde el portal cuando no lo uses; al reiniciarlo tarda un poco en quedar disponible.
5. **Orden.** Al terminar una sesión desde una red ajena, quita la regla de firewall que agregaste.

## Ruta A — Crear la base desde DataGrip

1. Abre DataGrip y crea un origen de datos: **File → New → Data Source → MySQL**.
2. Completa **Host**, **Port** (`3306` por defecto), **User** y **Password**. Deja **Database** vacío para poder ejecutar el `CREATE DATABASE`.
3. Si el servidor es el de Azure, abre la pestaña **SSH/SSL** y activa **Use SSL**.
4. Pulsa **Test Connection**. Si DataGrip pide descargar el driver de MySQL, acepta.
5. Abre [`db/init.sql`](init.sql) en el editor SQL.
6. Selecciona el origen de datos MySQL y ejecuta el script completo.
7. Actualiza el esquema en el panel **Database Explorer**. Deben aparecer las tablas `User`, `Project`, `Plan` y `ShareLink` dentro de la base `floorplan`.

El script crea la base con `utf8mb4` y `utf8mb4_unicode_ci`, que admiten tildes y caracteres fuera del inglés.

Los cambios que hagas desde DataGrip no quedan versionados. Los cambios de estructura se hacen en `schema.prisma` y se aplican con migraciones.

### Crear un usuario de aplicación (recomendado)

No uses `root` ni el usuario administrador del servidor para la API. Crea un usuario dedicado con permisos solo sobre la base del proyecto:

```sql
CREATE USER 'floorplan_app'@'localhost' IDENTIFIED BY '<contraseña-local>';
GRANT ALL PRIVILEGES ON floorplan.* TO 'floorplan_app'@'localhost';
FLUSH PRIVILEGES;
```

En un servidor remoto como el de Azure, cambia `'localhost'` por `'%'` (el acceso real lo limita el firewall del servidor) y usa una contraseña distinta de la local. Antes de un uso productivo, restringe los permisos a los que realmente necesita la aplicación.

## Ruta B — Crear la base con Prisma Migrate

Es la ruta que se usó en Azure. **No ejecutes `db/init.sql` antes**, porque las tablas ya existirían y Prisma detectaría un esquema no registrado.

1. Crea solo la base vacía en MySQL:

   ```sql
   CREATE DATABASE `floorplan`
       CHARACTER SET utf8mb4
       COLLATE utf8mb4_unicode_ci;
   ```

2. Crea `apps/api/.env` (archivo local, ignorado por Git) con la cadena de conexión.

   Servidor local:

   ```dotenv
   DATABASE_URL="mysql://floorplan_app:CONTRASEÑA@localhost:3306/floorplan"
   ```

   Servidor de Azure (TLS obligatorio):

   ```dotenv
   DATABASE_URL="mysql://USUARIO:CONTRASEÑA@NOMBRE-DEL-SERVIDOR.mysql.database.azure.com:3306/floorplan?sslaccept=strict"
   ```

   Prisma carga `.env` desde el directorio de `apps/api`. El host de Azure y la contraseña los entrega quien administra el servidor. Para ejecutar la API con Azure Functions Core Tools, `DATABASE_URL` también debe estar en `apps/api/local.settings.json`. No uses `.env.example` como archivo real ni subas credenciales.

3. Aplica la migración y genera el cliente:

   ```powershell
   pnpm db:migrate
   pnpm db:generate
   ```

   `pnpm db:migrate` ejecuta `prisma migrate deploy`, que aplica las migraciones versionadas sin borrar datos. `pnpm db:migrate:dev` queda disponible para desarrollo, pero crea una base shadow y requiere permisos adicionales. No ejecutes migraciones contra el servidor del equipo sin avisar.

### Si ya ejecutaste `db/init.sql` manualmente

No vuelvas a ejecutar la migración. Regístrala como aplicada para que Prisma no intente crear las tablas otra vez:

```powershell
pnpm --filter api exec prisma migrate resolve --applied 20261110120000_init_users_projects
```

Después puedes usar `pnpm db:generate` con normalidad.

## Modelo de datos

| Tabla | Campos principales | Regla |
|---|---|---|
| `User` | `id`, `email` único, `passwordHash`, `displayName`, fechas | La contraseña se guarda solo como hash bcrypt (12 rondas), nunca en texto plano. |
| `Project` | `id`, `userId`, `name`, fechas | Cada proyecto pertenece a un único usuario. `userId` tiene índice junto a `updatedAt`. |
| `Plan` | `id`, `projectId`, `name`, `data` JSON, fechas | El contenido del plano vive en `data`; la propiedad se hereda del proyecto. |
| `ShareLink` | `id`, `projectId`, `tokenHash` único, `createdAt`, `expiresAt?`, `revokedAt?` | `tokenHash` guarda `SHA-256(token)` en hexadecimal; el token en claro nunca se persiste. La revocación y la caducidad son lógicas. |

Además existe la tabla `_prisma_migrations`, que Prisma usa para registrar las migraciones aplicadas.

Las relaciones usan `ON DELETE CASCADE`: al borrar un usuario se borran sus proyectos y, al borrar un proyecto, sus planes y sus enlaces compartidos.

En el servidor de Azure los nombres aparecen en minúsculas (`user`, `project`, `plan`, `sharelink`) porque usa `lower_case_table_names = 1`, valor que solo se puede elegir al crear el servidor. Prisma funciona igual con ambas capitalizaciones.

## Aislamiento entre usuarios

El esquema por sí solo no impide que una consulta mal escrita lea datos de otro usuario. Por eso la API aplica siempre el `userId` de la sesión en cada consulta:

- Listar: `prisma.project.findMany({ where: { userId: session.userId } })`.
- Abrir o modificar: `prisma.project.findFirst({ where: { id, userId: session.userId } })`.
- Planes: verificar `project.userId` antes de leer o escribir, por ejemplo con `where: { id, project: { userId: session.userId } }`.
- Si el recurso no pertenece al usuario, responde `404`, no `403`, para no revelar que existe.

Las rutas/controladores no consultan Prisma directamente; el filtro vive en la capa de acceso a datos y en la de servicios, según la arquitectura del proyecto.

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

-- La contraseña debe estar hasheada: el prefijo esperado es $2b$12$
SELECT LEFT(`passwordHash`, 7) AS prefijo FROM `User` LIMIT 5;
```

Para comprobar el aislamiento con datos de prueba, crea dos usuarios y dos proyectos, y verifica que una consulta con el `userId` del primero no devuelva el proyecto del segundo. Usa siempre datos ficticios.

## Credenciales

La cadena de conexión MySQL se configura mediante `DATABASE_URL` en el entorno local y en el entorno de despliegue, con el formato `mysql://USER:PASSWORD@HOST:3306/DATABASE`. Codifica los caracteres reservados de usuario o contraseña según el formato URL. Mantén secretos fuera del código, Git, documentación y ejemplos. El archivo raíz `.env.example` contiene valores ficticios: reemplázalos solo en el `.env` local, que no debe versionarse. No compartas cadenas de conexión reales en reportes o capturas.

## Estado de verificación

- `prisma validate` y `prisma migrate diff` se ejecutaron correctamente sobre el esquema actual.
- La migración inicial se aplicó a una instancia real de Azure Database for MySQL (12-11-2026): existen las tablas `user`, `project`, `plan` y `_prisma_migrations`, con ambas llaves foráneas activas.
- La migración de `ShareLink` se aplicó el 17-11-2026 con `prisma migrate deploy`, después de exportar un respaldo lógico de datos y del registro de migraciones a una carpeta fuera del repositorio. `migrate status` confirma que la base está al día.
- La API implementa autenticación, CRUD de proyectos y planos y enlaces compartidos. `scripts/api-smoke.ps1` ejecutó 56 comprobaciones contra ese servidor sin fallos en su momento; tras el deploy del 22-11-2026 no se repitió el smoke completo para no crear más usuarios de prueba. **Pendiente:** borrar los usuarios `@fsuni.test` que quedaron de smokes anteriores; el firewall de MySQL rechaza la IP actual y la limpieza debe ejecutarse desde una IP autorizada con `apps/api/scripts/cleanup-test-users.mjs`. Ver `docs/ficha-backend.md`.
- La web integrada se verificó en navegador el 13-11-2026: registro, creación de proyecto, autoguardado de un cambio, recarga desde MySQL y aislamiento entre dos cuentas. El 18-11 se repitió la suite de 56 comprobaciones contra el dominio desplegado. El 19-11 se verificó el consumidor del enlace público en navegador headless con un plano real: `/ver/:token` sin sesión devolvió `200` con `no-store`, dibujó el lienzo 3D y mostró el nombre de la propiedad sin errores de consola; además se creó el enlace desde la web desplegada y se comprobó que la URL generada usa `/ver/`.
- Despliegue verificado el 18-11-2026: la Function App Linux se conecta a este MySQL con `require_secure_transport=ON` y `tls_version=TLSv1.2,TLSv1.3`; el firewall conserva las IP de desarrollo y `AllowAzureServices` (se eliminó la regla abierta temporal). `GET /api/health` y las 56 comprobaciones pasaron contra la URL pública bajo el mismo origen.
- Publicación conjunta verificada el 22-11-2026: API y web desplegadas desde el mismo origen, 21 funciones registradas, `GET /api/health` → `200`, `POST /api/v1/photo-analysis` sin sesión → `401` y bundle remoto de la web igual al local. No se ejecutó el smoke completo ni la prueba con foto real después de este deploy; ambos quedan para el cierre del Hito 3.

## Limitaciones conocidas

- La web consume la API y persiste los proyectos en MySQL; la verificación de extremo a extremo se hizo en local (13-11-2026) y contra el despliegue (18-11 y 19-11-2026).
- La API y la web están desplegadas bajo el mismo origen en el Static Web App. Las peticiones directas a la Function App vinculada devuelven `400`, así que el cliente soportado es el dominio del SWA.
- El acceso al servidor depende del firewall por rangos de IP, por lo que desde una red no autorizada la conexión falla.
- El servidor es de desarrollo: alta disponibilidad desactivada, sin red virtual y con consumo de crédito mientras está encendido.