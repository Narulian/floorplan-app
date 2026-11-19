# API — Floorplan Studio

> Backend del Hito 2: Azure Functions v4 (Node/TypeScript) + Prisma ORM + MySQL 8.4.
> Última actualización: **19-11-2026**.

## URL base

| Entorno | URL |
|---|---|
| Local | `http://localhost:7071/api` |
| Rutas de negocio | `/api/v1/*` |
| Comprobación de salud | `GET /api/health` (no consulta la base de datos) |

Antes de arrancar la API hay que compilar: `pnpm --filter api build && pnpm dev:api`. `func start` carga las funciones desde `apps/api/dist`, que no se versiona.

## Sesión

- Al registrarse o iniciar sesión, el servidor firma un **JWT HS256** (librería `jose`) y lo envía en la cookie **`fp_session`** con `HttpOnly`, `SameSite=Lax`, `Path=/` y 7 días de vigencia. En Azure agrega `Secure`.
- El cliente **nunca ve el token**: no hay que leer ni guardar nada. Basta con enviar cookies (`credentials: 'include'` en `fetch`).
- `SameSite` se configura con `SESSION_COOKIE_SAME_SITE` (`Lax` por defecto). Si web y API quedan en dominios distintos, usa `None` (la API fuerza `Secure` y ambas deben ir por HTTPS).
- `SESSION_SECRET` debe tener al menos 32 caracteres en `apps/api/local.settings.json`. Si falta, la API responde `500` al intentar crear o verificar una sesión.
- `POST /auth/logout` borra la cookie, pero no revoca el token: uno copiado seguiría siendo válido hasta su expiración.

## CORS

El origen del cliente se declara con `CORS_ORIGINS` (lista separada por comas). Sin configurar, la API admite el servidor de desarrollo de Vite:

```text
http://localhost:5173,http://127.0.0.1:5173
```

- La respuesta usa el **origen exacto** de la petición (nunca `*`), con `Access-Control-Allow-Credentials: true`, porque la sesión viaja en cookie.
- `OPTIONS /api/v1/{*rest}` devuelve `204` con las cabeceras del preflight. Un origen no listado no recibe cabeceras CORS y el navegador bloquea la respuesta.
- CORS se aplica en código (`apps/api/src/lib/cors.ts` y `apps/api/src/functions/cors.ts`), no en `host.json`, para que funcione igual en local y en Azure.
- En desarrollo la web usa el proxy de Vite bajo `/api`, así que las peticiones son same-origin; CORS se necesita cuando web y API se sirven desde orígenes distintos.

## Autenticación y autorización

- Todos los endpoints de proyectos y planos exigen sesión; sin cookie válida responden `401`.
- Cada consulta filtra por el `userId` de la sesión. Si el recurso existe pero es de otro usuario, responde **`404`** (no `403`) para no revelar su existencia.

## Formato de errores

Todas las respuestas de error tienen la misma forma:

```json
{ "error": "Mensaje en español para el usuario" }
```

| Código | Cuándo |
|---|---|
| `400` | Cuerpo ausente, JSON inválido, campo faltante o fuera de rango |
| `401` | Sin sesión válida, o credenciales incorrectas en login |
| `404` | El recurso no existe o pertenece a otro usuario |
| `409` | Ya existe una cuenta con ese correo |
| `413` | Cuerpo mayor a 1 000 000 de caracteres |
| `500` | Error interno (no expone detalles) |

## Validaciones

| Campo | Regla |
|---|---|
| `email` | Formato de correo válido; se guarda en minúsculas |
| `password` | 8–72 caracteres (bcrypt solo usa los primeros 72 bytes) |
| `displayName` | 2–80 caracteres |
| `name` (proyecto o plano) | 1–120 caracteres |
| `data` (plano) | Objeto o arreglo JSON; se guarda en una columna `JSON` de MySQL |

Los espacios al inicio y al final se recortan. El cuerpo de la petición no puede superar 1 MB.

## Endpoints

15 rutas de negocio más el health check.

### Autenticación

| Método | Ruta | Sesión | Descripción |
|---|---|---|---|
| POST | `/api/v1/auth/register` | No | Crea la cuenta y deja la sesión iniciada (`201`) |
| POST | `/api/v1/auth/login` | No | Inicia sesión con email y contraseña (`200`) |
| POST | `/api/v1/auth/logout` | No | Borra la cookie de sesión (`204`) |
| GET | `/api/v1/auth/me` | Sí | Devuelve el usuario de la sesión |

`register` recibe `{ email, password, displayName }` y devuelve `{ user }`. `login` recibe `{ email, password }` y devuelve `{ user }`. La respuesta nunca incluye `passwordHash`; `user` contiene `id`, `email`, `displayName`, `createdAt` y `updatedAt`.

### Proyectos

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/v1/projects` | Lista los proyectos del usuario (más reciente primero) con `_count.plans` |
| POST | `/api/v1/projects` | Crea un proyecto: `{ "name": "Mi casa" }` → `201` |
| GET | `/api/v1/projects/{projectId}` | Devuelve el proyecto con su lista de planos |
| PATCH | `/api/v1/projects/{projectId}` | Renombra: `{ "name": "Nuevo nombre" }` |
| DELETE | `/api/v1/projects/{projectId}` | Elimina el proyecto y sus planos en cascada (`204`) |

### Planos

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/v1/projects/{projectId}/plans` | Lista los planos del proyecto (sin el contenido `data`) |
| POST | `/api/v1/projects/{projectId}/plans` | Crea un plano: `{ "name", "data" }` → `201` |
| GET | `/api/v1/plans/{planId}` | Devuelve el plano completo, incluido `data` |
| PATCH | `/api/v1/plans/{planId}` | Actualiza `name` y/o `data` |
| DELETE | `/api/v1/plans/{planId}` | Elimina el plano (`204`) |

El listado y la creación de planos viven bajo el proyecto para verificar la propiedad en una sola consulta. La lectura, actualización y borrado usan el id del plano y validan la cadena plano → proyecto → usuario.

### Enlaces públicos de solo lectura

| Método | Ruta | Sesión | Descripción |
|---|---|---|---|
| GET | `/api/v1/shared/{token}` | No | Devuelve una propiedad y su plano para visualización pública, sin permitir edición. |

La respuesta exitosa tiene la forma `{ "project": { "name": string }, "plan": { "name": string, "data": FloorPlan, "updatedAt": string } }`. El cliente no envía cookies para esta ruta. Si el token no existe, fue revocado o venció, el servicio responde `404` con el mismo mensaje en los tres casos, para no revelar el estado del enlace. El token solo se usa como parte de la ruta para abrir el visor; no se registra ni se guarda en `localStorage`. **Estado al 19-11-2026:** contrato definido; el handler de esta ruta aún está pendiente en la API.

## Ejemplo completo (PowerShell)

```powershell
$base = 'http://localhost:7071/api'
$s = New-Object Microsoft.PowerShell.Commands.WebRequestSession

# Registro (deja la cookie de sesión en $s)
Invoke-RestMethod -Method Post -Uri "$base/v1/auth/register" -WebSession $s `
  -ContentType 'application/json' `
  -Body '{"email":"demo@ejemplo.cl","password":"ClaveSegura123","displayName":"Demo"}'

# Crear proyecto
$project = (Invoke-RestMethod -Method Post -Uri "$base/v1/projects" -WebSession $s `
  -ContentType 'application/json' -Body '{"name":"Mi casa"}').project

# Crear plano
$body = @{
  name = 'Planta baja'
  data = @{ width = 8; height = 6; walls = @(@{ x1 = 0; y1 = 0; x2 = 8; y2 = 0 }) }
} | ConvertTo-Json -Depth 10
$plan = (Invoke-RestMethod -Method Post -Uri "$base/v1/projects/$($project.id)/plans" -WebSession $s `
  -ContentType 'application/json' -Body $body).plan

# Leer el plano guardado
Invoke-RestMethod -Uri "$base/v1/plans/$($plan.id)" -WebSession $s | ConvertTo-Json -Depth 10
```

Usa siempre datos ficticios en las pruebas y bórralos al terminar.

## Cliente web

- La API es el repositorio normal: un proyecto del editor equivale a un `Project` con un `Plan` que guarda el `FloorPlan` completo en `data`.
- En desarrollo `VITE_API_BASE_URL` queda vacío y el proxy de Vite reenvía `/api` a `http://localhost:7071`. En otros entornos debe apuntar a la base URL de la API.
- `localStorage` solo se usa para importar proyectos históricos y para el modo de prueba con `VITE_AUTH_MODE=test` (solo en desarrollo; no crea cuentas ni persiste sesión).
- La sesión es obligatoria en el modo normal: sin `GET /auth/me` válido no se muestra la aplicación.

## Limitaciones conocidas

- **CORS por lista de orígenes:** los orígenes permitidos se declaran en `CORS_ORIGINS`. No se usa `*` porque la sesión depende de cookies; para dominios distintos hay que agregar el origen y usar `SESSION_COOKIE_SAME_SITE=None`.
- **Sin límite de intentos de login** ni bloqueo por fuerza bruta.
- **Sin recuperación de contraseña.**
- **Sin revocación de sesión:** el logout solo borra la cookie.
- **Sin despliegue:** la API solo corre en el equipo de desarrollo, no en Azure.
- La suite de pruebas es un guion de integración manual; no está versionada como colección automatizada.
