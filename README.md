# Floorplan Studio

**Floorplan Studio** ayuda a quienes diseñan o planifican una vivienda a editar su distribución en 2D y explorarla en 3D, con reconocimiento de muebles desde fotografías.

## Estado del proyecto

**Hitos 2 y 3 — backend, API y web integrada.**

- **Backend:** hay un servidor MySQL 8.4 en Azure (Azure Database for MySQL, servidor flexible) con las migraciones inicial y de enlaces compartidos aplicadas. La API (Azure Functions v4) implementa registro, inicio y cierre de sesión, consulta de la sesión actual, CRUD de proyectos y planos, análisis de fotos con Gemini y gestión de enlaces públicos de solo lectura (19 endpoints), con contraseñas en bcrypt, sesión en cookie HttpOnly con JWT y CORS con lista explícita de orígenes. Cada consulta privada filtra por el usuario dueño y responde `404` si el recurso es ajeno. La suite versionada pasó con 56 comprobaciones contra Azure MySQL.
- **Editor web:** crea, lista, abre, renombra, duplica, elimina y guarda proyectos/planos mediante la API autenticada; `localStorage` queda para importar proyectos históricos y para el modo de prueba local. El flujo registro → crear/editar → recargar y el aislamiento entre cuentas se verificaron en navegador contra la API en ejecución.
- **Despliegue verificado (18-11-2026):** API y web publicadas bajo el mismo origen en `https://delightful-plant-05955d71e.4.azurestaticapps.net`. El Static Web App sirve la web y proxya `/api/*` a la Function App de Azure, conectada al MySQL; `GET /api/health` devuelve `200` y la suite completa pasó con **56/56 comprobaciones** en ese dominio.
- **Despliegue de Gemini (21-11-2026):** web y API publicadas de nuevo en el mismo dominio. La API se publicó con build remoto de Linux y registra 21 funciones, incluida `photoAnalysis`; `/api/health` → `200`, `POST /api/v1/photo-analysis` sin sesión → `401` y smoke → **56/56**. El usuario guardó después `GEMINI_API_KEY` en la Function App; el nombre del ajuste ya aparece en Azure.
- **Corrección de Gemini (21-11-2026, publicada el 22-11-2026):** la primera prueba real con foto devolvió `502` porque `temperature` provocaba razonamiento interno y `maxOutputTokens: 2048` truncaba el JSON de Gemini. El commit `4978127` corrige el payload, eleva el límite a `8192`, ignora partes de razonamiento y mejora el prompt. Verificado en local (`pnpm test` 64/64, typecheck 4/4, build de API correcto) y con una llamada directa a Gemini usando la foto real: `200`/`STOP` y 6 objetos válidos.
- **Ubicación de muebles desde foto (21-11-2026):** el commit `3dd8d82` añade `nivel` y `profundidad` al análisis, conserva el orden izquierda→derecha de la foto a lo largo de la pared del fondo, coloca campanas, microondas y televisiones a su altura real y separa capas para que una campana pueda quedar sobre la estufa. Verificado con `pnpm test` 66/66, typecheck 4/4, build web correcto, llamada directa a Gemini con 5 objetos ordenados y comprobación en navegador del microondas en `z=0.24`, `y=1.095`. Publicada el 22-11-2026.
- **Módulo de cocina (21-11-2026):** el commit de esta mejora añade la categoría `modulo-cocina` y un modelo 3D con base y encimera a 0,92 m, hueco abierto para el microondas y dos puertas superiores; la encimera continua hacia el `fregadero`. Verificado con `pnpm test` 68/68, typecheck 4/4 y build web correcto. Publicado el 22-11-2026; pendiente de validación visual.
- **Fase 1 de aberturas (21-11-2026):** se añaden `ventana` y `puerta` al análisis de foto con campo `pared` (`fondo`, `izquierda`, `derecha`, `frente`), anclaje/rotación automáticos y selector de pared en la revisión humana; los modelos 3D ya incluyen marco y hoja. Verificado con `pnpm test` 70/70, typecheck 4/4 y build web correcto. Sin fine-tuning. Publicado el 22-11-2026; pendiente de validación visual y de la Fase 2 (huecos reales).
- **Publicación conjunta (22-11-2026):** tras la aprobación del usuario se publicaron juntos el fix de Gemini, la ubicación semántica, el módulo de cocina y la Fase 1 de aberturas. API con 21 funciones, `/api/health` → `200` y `POST /api/v1/photo-analysis` sin sesión → `401`; web desplegada con el mismo bundle que `apps/web/dist`. El usuario reportó que la ventana no se reconocía con el despliegue anterior; falta repetir la prueba con la sesión ya iniciada.
- **Enlaces compartidos (19-11-2026):** desde Inicio o desde los editores se crea, consulta y revoca un enlace público; el visitante abre `/ver/:token` sin sesión y recorre el plano en 3D solo lectura (`/shared/:token` sigue funcionando como alias). La web desplegada incluye esta integración.
- **Pendiente:** repetir la prueba con foto real ahora que API y web están publicadas; validar un enlace válido desde un celular físico siguiendo [`docs/prueba-celular.md`](docs/prueba-celular.md); completar el documento técnico del Hito 2 y el manual y video del Hito 3. Dos usuarios `@fsuni.test` del último smoke quedaron en la base de desarrollo porque la limpieza local no pudo conectar con Azure MySQL por firewall.

La base de datos es **MySQL, accedida mediante Prisma ORM** y administrada desde DataGrip de JetBrains como cliente gráfico. Esto modifica la arquitectura declarada en la propuesta comercial del Hito 1, que especificaba PostgreSQL en Azure Database for PostgreSQL. El motivo del cambio es que FSUni ya tiene experiencia con MySQL y se enfocará en la capa de datos; la decisión y su trazabilidad se registran en la bitácora. DataGrip no aloja la base de datos: es solo el cliente.

## Equipo

- [Narulian](https://github.com/Narulian)
- [FSUni](https://github.com/FSUni) — integrante del equipo; cuenta con experiencia en MySQL y se enfoca en la capa de datos.

## Stack tecnológico

- **Workspace:** pnpm 10.12.4 y TypeScript.
- **Web:** React 19, Vite 6 y React Router 7.
- **Editor 2D:** Konva 9 y `react-konva`.
- **Editor 3D:** Three.js, React Three Fiber y Drei.
- **Reconocimiento de muebles desde foto:** Gemini Flash analiza la imagen en el backend y devuelve categorías, recuadros y colores validados; COCO-SSD queda como respaldo local. El catálogo incluye refrigeradores, microondas, horno, fregadero, estufa, campana, alacena, encimeras y muebles a medida; ignora frascos y objetos pequeños, usa el recuadro detectado como guía y sustituye muebles del mismo tipo. La revisión distingue el origen de cada detección antes de aplicarla. Los muebles creados pueden bloquearse, moverse o eliminarse desde los editores 2D y 3D.
- **API:** Node.js, TypeScript y Azure Functions v4, organizada en capas (rutas/controladores, lógica de negocio y acceso a datos).
- **Datos remotos:** MySQL 8.4 en Azure y Prisma ORM. El esquema define `User`, `Project`, `Plan` y `ShareLink`, y las migraciones inicial y de enlaces compartidos están versionadas.
- **Autenticación:** contraseñas con bcrypt (12 rondas) y sesión mediante JWT en cookie HttpOnly.
- **Persistencia de proyectos:** API/MySQL como repositorio normal. `localStorage` se conserva para importar proyectos históricos y para el modo de prueba local de desarrollo.
- **Aplicación móvil:** Expo 53 y React Native 0.79.
- **Código compartido:** paquete TypeScript `@floorplan/shared`, con pruebas Vitest.

## Estructura del repositorio

```text
floorplan-app/
├── .env.example
├── README.md
├── prompt-app-planos-3d.md
├── iniciar-app.bat
├── package.json
├── pnpm-lock.yaml
├── pnpm-workspace.yaml
├── apps/
│   ├── api/
│   │   ├── host.json
│   │   ├── local.settings.json.example
│   │   ├── package.json
│   │   ├── prisma/
│   │   │   ├── schema.prisma
│   │   │   └── migrations/
│   │   └── src/
│   ├── mobile/
│   │   ├── App.tsx
│   │   └── package.json
│   └── web/
│       ├── package.json
│       └── src/
│           ├── components/
│           ├── config/
│           ├── context/
│           ├── features/
│           ├── hooks/
│           ├── lib/
│           └── routes/
│               ├── editor-2d/
│               └── editor-3d/
├── db/
│   ├── README-DB.md
│   └── init.sql
├── docs/
│   ├── bitacora-decisiones.md
│   ├── diagrama-arquitectura.md
│   ├── instalacion-portatil.md
│   ├── mapa-producto.md
│   ├── prueba-celular.md
│   └── uso-ia.md
└── packages/
    └── shared/
        ├── package.json
        └── src/
            ├── floorplan/
            ├── geometry.ts
            ├── normativa.ts
            ├── roomClassification.ts
            └── floorplan.test.ts
```

`apps/api/prisma/schema.prisma` contiene el modelo de datos canónico y `apps/api/prisma/migrations/` las migraciones versionadas que aplica `prisma migrate deploy`. La carpeta `/db` guarda la copia manual del DDL (`init.sql`) y la guía de la base de datos.

## Instalación y ejecución

### Requisitos

- Node.js LTS y Corepack.
- pnpm 10.12.4 (se puede activar con Corepack).
- Azure Functions Core Tools v4 para ejecutar la API localmente.
- Un servidor MySQL accesible para ejecutar la API: el servidor de desarrollo en Azure o un MySQL local. El editor web puede ejecutarse sin base de datos.

En un PC de la universidad sin permisos de administrador, sigue la [guía de instalación portátil](docs/instalacion-portatil.md).

### Preparar el entorno en Windows

Desde PowerShell, en la raíz del repositorio:

```powershell
corepack enable pnpm
corepack prepare pnpm@10.12.4 --activate
pnpm install --frozen-lockfile
Copy-Item .env.example .env
Copy-Item apps/api/local.settings.json.example apps/api/local.settings.json
```

Configura `DATABASE_URL` con la cadena MySQL del servidor de desarrollo. Prisma la lee desde `apps/api/.env` y Azure Functions Core Tools desde `apps/api/local.settings.json`, por lo que debe estar en ambos. El formato de ejemplo es `mysql://USER:PASSWORD@HOST:3306/DATABASE`; para el servidor de Azure se agrega el parámetro de TLS que indica [`db/README-DB.md`](db/README-DB.md). Codifica los caracteres reservados de usuario o contraseña según el formato URL. No copies credenciales a código, documentación ni al repositorio; `.env`, `apps/api/.env` y `apps/api/local.settings.json` son archivos locales y no deben versionarse.

**Acceso al servidor de Azure:** el firewall solo acepta los rangos de IP autorizados, así que desde otra red la conexión falla hasta que se autorice esa IP. Las credenciales se piden a quien administra el servidor por un canal privado. El servidor consume crédito de Azure for Students mientras esté encendido.

### Base de datos y migraciones

```powershell
pnpm db:generate     # genera el cliente de Prisma
pnpm db:migrate      # aplica las migraciones versionadas (prisma migrate deploy)
```

Las migraciones `20261110120000_init_users_projects` y `20261117120000_add_share_links` ya se aplicaron al servidor de desarrollo de Azure (la segunda el 17-11-2026, tras un respaldo lógico). No ejecutes migraciones en una base compartida sin autorización. El detalle de las rutas de creación de la base (DataGrip o Prisma Migrate) está en [`db/README-DB.md`](db/README-DB.md).

### Ejecutar la aplicación web

```powershell
pnpm dev:web
```

Vite muestra la dirección local en la terminal, normalmente `http://localhost:5173`.
Para probar la interfaz sin la API ni MySQL, inicia Vite con `VITE_AUTH_MODE=test` (por ejemplo, `$env:VITE_AUTH_MODE="test"; pnpm dev:web`). El modo simula una sesión solo durante el desarrollo; no crea usuarios ni persiste la sesión. En ese modo el análisis de fotos omite la llamada a Gemini y usa directamente el detector local. Déjalo vacío para usar la autenticación real.

`iniciar-app.bat` elige solo el destino del proxy `/api`: si detecta una API local escuchando en `localhost:7071`, la usa; si no, reenvía `/api` al sitio desplegado, donde registro e inicio de sesión funcionan sin depender de la MySQL local. Por eso el lanzador normal ya funciona sin levantar la API. `iniciar-app.bat web-remoto` fuerza el backend desplegado y `iniciar-app.bat web-local` fuerza la API local. El proxy elimina el `Domain` de Azure y el atributo `Secure` de la cookie de sesión solo en desarrollo, para que `http://localhost` pueda guardarla. También puedes fijar otro destino con `VITE_API_PROXY_TARGET=<origen>`.

### Ejecutar la API

Con Azure Functions Core Tools v4 instalado y `apps/api/local.settings.json` configurado (`DATABASE_URL`, `SESSION_SECRET` de al menos 32 caracteres y, si se necesita, `CORS_ORIGINS` y `SESSION_COOKIE_SAME_SITE`). Para habilitar el análisis de fotos añade también `GEMINI_API_KEY` como ajuste local; `GEMINI_MODEL` es opcional. Nunca escribas la clave real en este repositorio ni en la documentación.

```powershell
pnpm --filter api build   # compila TypeScript a apps/api/dist
pnpm dev:api              # levanta Azure Functions en el puerto 7071
```

El paso de compilación es obligatorio: `func start` carga las funciones desde `apps/api/dist` (campo `main` de `apps/api/package.json`), que no se versiona por estar en `.gitignore`; si esa carpeta no existe, no hay funciones que registrar. Si no puedes instalar Core Tools con permisos de administrador, `iniciar-app.bat api` compila y ejecuta la API usando la copia portátil de `tools/func`.

La comprobación de salud es `GET http://localhost:7071/api/health`. Esa ruta no usa la base de datos, así que no prueba la conexión a MySQL. La web consume la API bajo `/api/v1`; en desarrollo `VITE_API_BASE_URL` queda vacío y el proxy de Vite reenvía `/api` a `http://localhost:7071`. Para otros entornos debe apuntar a la base URL de la API. Para orígenes distintos al proxy local, declara la URL de la web en `CORS_ORIGINS` y usa `SESSION_COOKIE_SAME_SITE=None` con HTTPS. El cuerpo JSON de la API tiene un límite de 1 000 000 de caracteres; `POST /api/v1/photo-analysis` admite hasta 6 000 000 porque recibe la imagen en base64. La web limita los planos a 1 MB y reescala las fotos antes de enviarlas. La tabla completa de endpoints, con cuerpos de petición y códigos de respuesta, está en [`docs/api.md`](docs/api.md).

### Ejecutar la aplicación móvil

```powershell
pnpm dev:mobile
```

### Verificaciones

```powershell
pnpm test
pnpm typecheck
pnpm --filter web build
```

`pnpm test` ejecuta las pruebas del paquete compartido. El build web puede advertir sobre chunks grandes; una advertencia no bloqueante no significa por sí sola que la compilación haya fallado.

## Enlaces clave

- [Diagrama de arquitectura](docs/diagrama-arquitectura.md)
- [Mapa del producto](docs/mapa-producto.md)
- [Bitácora de decisiones](docs/bitacora-decisiones.md)
- [Registro de uso de IA](docs/uso-ia.md)
- [Guía de instalación portátil en Windows](docs/instalacion-portatil.md)
- [API: endpoints y contratos](docs/api.md)
- [Base de datos: guía y modelo](db/README-DB.md)
- [Esquema de datos Prisma](apps/api/prisma/schema.prisma)
- [Script SQL del esquema](db/init.sql)
- [Historial de contribuciones de FSUni](https://github.com/Narulian/floorplan-app/commits?author=FSUni)
- **Comprobaciones de integración:** [`scripts/api-smoke.ps1`](scripts/api-smoke.ps1) acepta `-Base` para apuntar a local o a la API publicada; usa correos `@fsuni.test` y debe ejecutarse solo contra bases de desarrollo. Borra los usuarios ficticios con `node apps/api/scripts/cleanup-test-users.mjs` desde `apps/api`. Comando ya ejecutado en Azure: `powershell.exe -ExecutionPolicy Bypass -File scripts\api-smoke.ps1 -Base https://delightful-plant-05955d71e.4.azurestaticapps.net/api`.

## Alcance y licencias

Los proyectos nuevos y sus planos se guardan en la API/MySQL y se restauran desde la cuenta. Las versiones locales anteriores pueden importarse desde la pantalla de inicio; sus copias no se eliminan hasta confirmarlo. El modo `VITE_AUTH_MODE=test` usa el repositorio local durante desarrollo y no crea una sesión real. El reconocimiento desde foto propone muebles y ubicaciones aproximadas; no reconstruye automáticamente el espacio. Desde el 21-11-2026, las detecciones de refrigerador y florero tienen modelo propio, la cama usa medidas coherentes con el catálogo, la posición inicial se elige cerca del recuadro visto en la foto y los muebles del mismo tipo se sustituyen en una sola operación (los bloqueados se conservan). El catálogo de cocina incorpora microondas, horno, fregadero, estufa, campana y alacena, y ahora también encimera y mueble a medida. Gemini Flash analiza la foto en el backend con salida JSON validada; si no hay clave o falla el proveedor, se usa COCO-SSD y la revisión lo indica. Las clases que no son muebles —como frascos, tazas o cubiertos— se descartan. La revisión muestra el origen (`Gemini` o `COCO`), la categoría y la confianza, y permite corregir o quitar detecciones antes de aplicarlas. La integración con Gemini está implementada y publicada. El ajuste `GEMINI_API_KEY` ya existe en la Function App; la primera prueba real reveló un JSON truncado por el límite de tokens, corregido en el commit `4978127` y validado con una llamada directa a Gemini (6 objetos en la foto de cocina). Esa corrección **está pendiente de publicar** porque el usuario decidió esperar, así que en producción todavía puede aparecer el detector COCO como respaldo hasta que se publique.

El paquete declara `UNLICENSED`: este repositorio no concede una licencia abierta para el código propio. Las dependencias y recursos de terceros conservan sus licencias y avisos.