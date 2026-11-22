# API — Floorplan Studio

> Backend del Hito 2: Azure Functions v4 (Node/TypeScript) + Prisma ORM + MySQL 8.4.
> Última actualización: **22-11-2026**.

## URL base

| Entorno | URL |
|---|---|
| **Producción (web + API, mismo origen)** | `https://delightful-plant-05955d71e.4.azurestaticapps.net` |
| Local | `http://localhost:7071/api` |
| Rutas de negocio | `/api/v1/*` |
| Comprobación de salud | `GET /api/health` (no consulta la base de datos) |

La URL de producción es el **Static Web App**: sirve la web y proxya `/api/*` a la Function App vinculada, de modo que la cookie `fp_session` viaja en el mismo origen (no hacen falta CORS ni `SameSite=None`). La Function App subyacente es `floorplan-api-fsuni`; después de vincularla, Azure le agrega autenticación "Azure Static Web Apps (Linked)" y **las peticiones directas a ella devuelven `400`**, así que el único cliente soportado es el dominio del Static Web App.

Antes de arrancar la API en local hay que compilar: `pnpm --filter api build && pnpm dev:api`. `func start` carga las funciones desde `apps/api/dist`, que no se versiona.

## Sesión

- Al registrarse o iniciar sesión, el servidor firma un **JWT HS256** (librería `jose`) y lo envía en la cookie **`fp_session`** con `HttpOnly`, `SameSite=Lax`, `Path=/` y 7 días de vigencia. En Azure agrega `Secure`.
- El cliente **nunca ve el token**: no hay que leer ni guardar nada. Basta con enviar cookies (`credentials: 'include'` en `fetch`).
- `SameSite` se configura con `SESSION_COOKIE_SAME_SITE` (`Lax` por defecto). Si web y API quedan en dominios distintos, usa `None` (la API fuerza `Secure` y ambas deben ir por HTTPS).
- `SESSION_SECRET` debe tener al menos 32 caracteres en `apps/api/local.settings.json`. Si falta, el registro y el login responden `500` al crear la sesión; una sesión existente se verifica como inválida (`401`).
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
| `413` | Cuerpo mayor a 1 000 000 de caracteres (6 000 000 en `/v1/photo-analysis`) |
| `502` | El proveedor de IA no pudo analizar la imagen |
| `503` | El análisis de fotos no está configurado en el servidor |
| `500` | Error interno (no expone detalles) |

## Validaciones

| Campo | Regla |
|---|---|
| `email` | Formato de correo válido; se guarda en minúsculas |
| `password` | 8–72 caracteres (bcrypt solo usa los primeros 72 bytes) |
| `displayName` | 2–80 caracteres |
| `name` (proyecto o plano) | 1–120 caracteres |
| `data` (plano) | Objeto o arreglo JSON; se guarda en una columna `JSON` de MySQL |
| `expiresAt` (compartir) | ISO 8601 con zona horaria; debe ser una fecha futura; se admite `null` |
| `token` (compartido) | 43 caracteres base64url (`A-Z a-z 0-9 - _`), resultante de 32 bytes aleatorios |

Los espacios al inicio y al final se recortan. El cuerpo de la petición no puede superar 1 MB, salvo en `/v1/photo-analysis`, que admite hasta 6 000 000 de caracteres porque recibe la imagen en base64.

## Endpoints

19 rutas de negocio más el health check.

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

### Enlaces compartidos de solo lectura

Un enlace público permite a un comprador remoto recorrer la propiedad en 3D sin tener cuenta. La gestión exige sesión y ser dueño del proyecto; la lectura es anónima.

| Método | Ruta | Sesión | Descripción |
|---|---|---|---|
| POST | `/api/v1/projects/{projectId}/share` | Sí | Crea o regenera el enlace → `201` |
| GET | `/api/v1/projects/{projectId}/share` | Sí | Estado del enlace, nunca devuelve el token → `200` |
| DELETE | `/api/v1/projects/{projectId}/share` | Sí | Revoca el enlace → `204` |
| GET | `/api/v1/shared/{token}` | No | Proyecto y plano más reciente → `200` |

`POST` admite cuerpo vacío, `{}` o `{ "expiresAt": "2026-11-26T00:00:00Z" }`. La fecha debe estar en formato ISO 8601 con zona horaria y ser futura; si se omite, `expiresAt` queda `null` y el enlace no caduca. Si ya hay un enlace activo, se revoca y se crea uno nuevo, de modo que el token anterior deja de funcionar. La respuesta es `{ "token", "createdAt", "expiresAt" }` y **el token se entrega únicamente en esa respuesta**: no se puede recuperar después con la `GET` de gestión.

`GET /api/v1/projects/{projectId}/share` devuelve `{ "active": boolean, "createdAt": string|null, "expiresAt": string|null }`. Si no existe ningún enlace, `active` es `false` y las fechas son `null`. Un enlace vencido o revocado figura con `active: false` y sus fechas. `DELETE` es idempotente: revoca el enlace activo y devuelve `204` aunque ya no hubiera uno.

`GET /api/v1/shared/{token}` valida primero el formato del token (43 caracteres base64url) y responde solo:

```json
{
  "project": { "name": "Mi casa" },
  "plan": {
    "name": "Planta baja",
    "data": { "width": 8, "height": 6 },
    "updatedAt": "2026-11-17T12:00:00.000Z"
  }
}
```

El token se genera con `crypto.randomBytes(32)` en base64url (256 bits de entropía) y en MySQL solo se almacena `SHA-256(token)` en hexadecimal: la base de datos nunca guarda el token en claro. Un token inexistente, revocado o vencido produce **el mismo `404` y el mismo mensaje** `{ "error": "Enlace no encontrado" }`; uno malformado produce `400`. La respuesta pública incluye `Cache-Control: no-store` y no expone `userId`, correos, ids internos, hashes ni otros planos. El enlace sigue siempre el plano más reciente del proyecto: si el dueño guarda cambios, el visitante los ve al recargar; si el proyecto aún no tiene planos, la respuesta es el mismo `404` uniforme.

**Atención:** `plan.data` es el `FloorPlan` completo. Si contiene fotos incrustadas como data URL, cualquier persona con el enlace podrá verlas. Solo se admite `GET` en `/shared/{token}`; los demás métodos (excepto el preflight `OPTIONS` de CORS) responden `404` del host.

El visor público de la web se sirve en `/ver/:token` y llama a esta lectura con `credentials: 'omit'`: no envía cookies, no registra el token en consola y no lo guarda en `localStorage`. Es una escena 3D de solo lectura que no usa el estado editable del editor.

### Análisis de fotos

| Método | Ruta | Sesión | Descripción |
|---|---|---|---|
| POST | `/api/v1/photo-analysis` | Sí | Analiza una foto con Gemini Flash → `200` |

Petición:

```json
{ "imageBase64": "<JPEG/PNG/WEBP en base64>", "mimeType": "image/jpeg" }
```

Respuesta:

```json
{
  "objects": [
    {
      "label": "encimera",
      "categoria": "encimera",
      "confianza": 0.91,
      "bbox": [0.12, 0.48, 0.55, 0.21],
      "nivel": "suelo",
      "profundidad": "fondo",
      "pared": "fondo"
    }
  ],
  "wallColor": "#f2efe8",
  "floorColor": "#b79a72",
  "notes": null,
  "provider": "gemini",
  "model": "gemini-3.6-flash"
}
```

`bbox` es `[x, y, ancho, alto]` normalizado entre 0 y 1. `nivel` vale `suelo`, `encimera` o `pared`; `profundidad` vale `fondo`, `media` o `primero`; y `pared` vale `fondo`, `izquierda`, `derecha` o `frente`. Cuando el proveedor omite estos campos, la API los deduce de la categoría y del recuadro (`pared` por defecto es `fondo`). La web usa `nivel` para dar altura al modelo 3D, `profundidad` junto con la coordenada horizontal del recuadro para conservar el orden de la foto y `pared` para anclar y girar correctamente ventanas y puertas. La API valida el objeto con el mismo normalizador que usa la web, descarta recuadros demasiado pequeños o solapados y limita la respuesta a 16 objetos. `categoria` pertenece al catálogo compartido e incluye `encimera`, `modulo-cocina` (mueble alto con puertas superiores y hueco para el microondas), `ventana`, `puerta` y `mueble`.

La credencial se lee de `GEMINI_API_KEY` y se envía al proveedor en la cabecera `x-goog-api-key`; no aparece en la URL, en logs ni en la respuesta. `GEMINI_MODEL` permite sobrescribir el modelo por defecto; el 22-11-2026 se recomendó fijarlo en `gemini-3.1-flash-lite` porque `gemini-3.6-flash` tardó 19–43 s en pruebas directas y `3.5`/`latest` tuvieron más picos de `503` que `3.1` en 5 repeticiones. `PHOTO_ANALYSIS_ENABLED` permite desactivar el proveedor sin borrar código ni credencial: con `false` (o `0`/`no`) la ruta devuelve `503` de forma inmediata. Si falta la clave, la respuesta también es `503`; si el proveedor falla o devuelve un JSON inválido, `502`. Ninguno de esos errores incluye la clave ni el cuerpo privado del proveedor.

La web reescala la imagen antes de enviarla y usa COCO-SSD como respaldo si la petición falla, mostrando el aviso «El análisis avanzado no está disponible ahora». En `VITE_AUTH_MODE=test` no se llama a este endpoint. La ruta exige sesión para evitar uso anónimo de un proveedor de pago, aunque el `userId` no se persista: el análisis no guarda datos de la imagen.

Comprobación ejecutada el 22-11-2026 tras publicar el payload corregido: la ruta aparece en el listado de 21 funciones, `GET /api/health` → `200` y `POST /api/v1/photo-analysis` sin cookie → `401`. La prueba con sesión y 5 muestras de las 2 fotos aportadas dio solo 2 resultados utilizables, dos `502` y un `500` desde la interfaz, con tiempos de hasta 70 s. **Decisión:** Gemini no se conserva como beta; se desactiva con `PHOTO_ANALYSIS_ENABLED=false` y la web continúa con COCO-SSD. El detalle está en `docs/ficha-backend.md` y en la bitácora. El cambio de código que lee la variable aún debe publicarse; hasta entonces el despliegue actual sigue intentando Gemini.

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

## Colección de peticiones

La carpeta [`apps/api/tests/`](../apps/api/tests) contiene `floorplan-api.postman_collection.json`, con registro, login, crear/leer/actualizar/borrar proyecto y plano, crear/leer sin sesión, revocar enlace y comprobaciones negativas. Está pensada para importar en Postman: completa las variables `email`, `password` y `displayName` con datos ficticios antes de usarla; no guardes credenciales reales ni tokens en la colección. La petición *Compartir — crear o regenerar* copia el token a la variable `shareToken` para poder leer y revocar el enlace.

## Cliente web

- La API es el repositorio normal: un proyecto del editor equivale a un `Project` con un `Plan` que guarda el `FloorPlan` completo en `data`.
- En desarrollo `VITE_API_BASE_URL` queda vacío y el proxy de Vite reenvía `/api` a `http://localhost:7071`. En otros entornos debe apuntar a la base URL de la API.
- `localStorage` solo se usa para importar proyectos históricos y para el modo de prueba con `VITE_AUTH_MODE=test` (solo en desarrollo; no crea cuentas ni persiste sesión).
- La sesión es obligatoria en el modo normal: sin `GET /auth/me` válido no se muestra la aplicación.
- El dueño gestiona los enlaces con el botón *Compartir* de Inicio o de los editores; el modal usa `POST/GET/DELETE /v1/projects/{projectId}/share` y muestra el token solo al crearlo.
- La vista del comprador es `/ver/:token` (con `/shared/:token` como alias de enlaces generados antes de la integración) y llama a `GET /v1/shared/{token}` con `credentials: 'omit'`. Esa ruta se monta fuera de `AuthProvider`/`ProjectProvider` para que un anónimo no sea redirigido a `/login`; reutiliza `Scene3D` en modo solo lectura y añade control táctil en primera persona.

## Limitaciones conocidas

- **CORS por lista de orígenes:** los orígenes permitidos se declaran en `CORS_ORIGINS`. No se usa `*` porque la sesión depende de cookies; para dominios distintos hay que agregar el origen y usar `SESSION_COOKIE_SAME_SITE=None`.
- **Sin límite de intentos de login** ni bloqueo por fuerza bruta.
- **Sin recuperación de contraseña.**
- **Sin revocación de sesión:** el logout solo borra la cookie.
- **Function App vinculada:** las peticiones directas a `floorplan-api-fsuni.azurewebsites.net` devuelven `400`; la API debe consumirse por el dominio del Static Web App.
- Los enlaces compartidos no tienen límite de frecuencia de acceso y no permiten revocar sesiones ya abiertas por el visitante (solo bloquean accesos nuevos).
- La suite de integración está versionada en `scripts/api-smoke.ps1` (56 comprobaciones), pero se ejecuta de forma manual: no está conectada a CI.

## Despliegue verificado (18-11-2026)

- API publicada en la Function App Linux `floorplan-api-fsuni` (Node 22, plan Consumption Y1, `westus2`), con build remoto de Oryx. `apps/api/package.json` incluye `postinstall: prisma generate` para que el cliente Prisma se genere en el servidor; sin ese hook, `tsc` falla en el build remoto.
- Web publicada en el Static Web App `floorplan-web-fsuni` (plan **Standard**; el vínculo "bring your own functions" no está disponible en el plan Free). `apps/web/public/staticwebapp.config.json` define el `navigationFallback` para el enrutador SPA.
- Firebase no interviene. Los secretos (`DATABASE_URL`, `SESSION_SECRET`) están como app settings de la Function App, nunca en el repositorio.
- Firewall de MySQL: reglas con las IP de desarrollo y `AllowAzureServices`; se eliminó la regla abierta temporal. `require_secure_transport=ON` y `tls_version=TLSv1.2,TLSv1.3`.
- Verificación ejecutada: `GET /api/health` → `200` en el dominio del SWA y `scripts/api-smoke.ps1 -Base https://delightful-plant-05955d71e.4.azurestaticapps.net/api` → **TOTAL=56 FALLOS=0**. Los usuarios `@fsuni.test` se eliminaron al terminar.
