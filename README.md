# Floorplan Studio

> **Promesa.** Para inmobiliarias cuyos compradores no pueden visitar una propiedad, Floorplan Studio permite publicar la planta en 3D y compartirla con un enlace de solo lectura que se recorre desde el celular.

Proyecto semestral de INGT1003 Arquitectura de Desarrollo (Móvil y Web), Universidad Mayor, segundo semestre 2026. Docente: Carlos Muñoz S.

## Producto publicado

| Qué | Dónde |
|---|---|
| Producto (web y API, mismo origen) | https://delightful-plant-05955d71e.4.azurestaticapps.net |
| Video promocional (2 min) | [pegar enlace visible sin pedir permisos] |
| Enlace de demostración del visor | [pegar un enlace `/ver/…` vigente] |

### Cómo probar el flujo principal (5 minutos)

1. Abrir la dirección publicada y crear una cuenta con datos ficticios (correo con formato válido y contraseña de 8 a 72 caracteres; no hay recuperación de contraseña).
2. En «Inicio», pulsar «Empezar» y elegir «Depto 2D + 2B».
3. Cambiar un color o mover un mueble y esperar el indicador «Guardado». Recargar la página: el plano sigue ahí.
4. Pulsar «Compartir», generar el enlace y copiarlo (se muestra una sola vez).
5. Abrirlo en una ventana privada o en el celular, sin sesión, y recorrer la propiedad en «Primera persona» (joystick y arrastre en el celular; flechas y mouse en computador).
6. Revocar el enlace y recargarlo: aparece el mensaje de enlace no disponible.

El procedimiento completo, con datos de prueba y solución de problemas, está en el [manual de uso e instalación](docs/manual-usuario.pdf).

## Estado al 23-11-2026

| Componente | Estado | Evidencia |
|---|---|---|
| Web integrada con la API y MySQL | Implementada | Registro, CRUD de proyectos y planos, autoguardado confirmado por el servidor y aislamiento entre cuentas (bitácora, 14-11) |
| Despliegue bajo un mismo origen | Publicado | Azure Static Web Apps (plan Standard) con una Function App vinculada y MySQL en Chile Central; `/api/health` responde 200 (bitácora, 18-11) |
| Enlaces compartidos y visor `/ver/:token` | Implementados | `scripts/api-smoke.ps1`: 56 de 56 comprobaciones contra el dominio publicado; prueba en navegador sin interfaz el 19-11 |
| Control táctil en primera persona | Implementado | Pruebas unitarias; prueba en celular físico [actualizar al ejecutarla, ver `docs/prueba-celular.md`] |
| Pruebas automáticas | `pnpm test` | 70 de 70 (22-11) |
| Reconocimiento de muebles desde foto | COCO-SSD en el navegador | La integración con Gemini quedó desactivada por configuración (`PHOTO_ANALYSIS_ENABLED=false`) tras la prueba del 22-11: 2 de 5 muestras utilizables, errores 500 y 502 y tiempos de 33 a 35 s [confirmar que el ajuste está aplicado en Azure] |

**Pendientes conocidos.** Prueba en un celular físico; prueba de instalación en un equipo limpio; eliminar los usuarios `@fsuni.test` que dejaron las pruebas de integración y crear la cuenta de demostración; validación con usuarios (planificada en el Hito 1, ver la documentación final).

**Limitaciones.** No hay recuperación de contraseña, límite de intentos de inicio de sesión ni revocación inmediata de la sesión (el cierre de sesión solo borra la cookie). La infraestructura es de desarrollo: firewall de MySQL por rangos de IP y sin alta disponibilidad. No se desarrolló una aplicación móvil nativa: el uso desde el celular es el visor web responsivo. Cada piso es un proyecto aparte.

## Equipo

| Integrante | GitHub | Áreas |
|---|---|---|
| Ilian Caamaño | [Narulian](https://github.com/Narulian) | Web (editores 2D y 3D, visor, control táctil), paquete compartido y documentación del producto |
| Fernando Sandoval | [FSUni](https://github.com/FSUni) | API, base de datos, despliegue y pruebas de integración |

Historial de contribuciones: [Narulian](https://github.com/Narulian/floorplan-app/commits?author=Narulian) · [FSUni](https://github.com/Narulian/floorplan-app/commits?author=FSUni)

## Documentación y entregables

- [Documentación final (Hitos 2 y 3)](docs/documentacion-final.pdf)
- [Manual de uso e instalación](docs/manual-usuario.pdf)
- [Bitácora de decisiones](docs/bitacora-decisiones.md)
- [Registro de uso de IA](docs/uso-ia.md)
- [API: endpoints y contratos](docs/api.md) · [colección de peticiones](apps/api/tests/)
- [Base de datos: guía y modelo](db/README-DB.md) · [esquema Prisma](apps/api/prisma/schema.prisma) · [script SQL](db/init.sql)
- [Diagrama de arquitectura](docs/diagrama-arquitectura.md) · [mapa del producto](docs/mapa-producto.md)
- [Guía de instalación portátil en Windows](docs/instalacion-portatil.md) · [prueba en celular](docs/prueba-celular.md)
- [Propuesta del Hito 1 (histórico, sin cambios)](docs/historico/propuesta-comercial-hito1.pdf)
- [Comprobaciones de integración](scripts/api-smoke.ps1): `-Base` apunta a local o a la API publicada. Usa correos `@fsuni.test` y debe ejecutarse solo contra bases de desarrollo; los usuarios ficticios se borran con `node apps/api/scripts/cleanup-test-users.mjs` desde `apps/api`.

## Stack tecnológico

- **Workspace:** pnpm 10.12.4 y TypeScript.
- **Web:** React 19, Vite 6 y React Router 7.
- **Editor 2D:** Konva 9 y `react-konva`. **Editor 3D:** Three.js, React Three Fiber y Drei.
- **Reconocimiento de muebles desde foto:** COCO-SSD con TensorFlow.js en el navegador. La integración con Gemini Flash, invocada desde la API con salida JSON validada, está implementada y desactivada por configuración.
- **API:** Node.js, TypeScript y Azure Functions v4 en capas (rutas, lógica de negocio y acceso a datos). 19 rutas de negocio más `/api/health`; la Function App registra 21 funciones.
- **Datos:** MySQL 8.4 en Azure Database for MySQL, con Prisma ORM. El esquema define `User`, `Project`, `Plan` y `ShareLink`.
- **Autenticación:** contraseñas con bcrypt (12 rondas) y sesión mediante JWT en cookie HttpOnly.
- **Alojamiento:** Azure Static Web Apps (plan Standard) y Function App en Linux con Node 22 y plan Consumption.
- **Aplicación móvil:** Expo 53 y React Native 0.79 (solo esqueleto, no forma parte de la entrega).
- **Código compartido:** paquete `@floorplan/shared`, con pruebas Vitest.

## Estructura del repositorio

```text
floorplan-app/
├── .env.example
├── README.md
├── prompt-app-planos-3d.md
├── iniciar-app.bat
├── package.json · pnpm-lock.yaml · pnpm-workspace.yaml
├── apps/
│   ├── api/            # Azure Functions: functions/ (rutas), services/ (negocio), repositories/ (datos)
│   │   ├── prisma/     # schema.prisma y migrations/
│   │   ├── scripts/    # limpieza de usuarios de prueba
│   │   └── tests/      # colección de peticiones
│   ├── mobile/         # Expo (esqueleto)
│   └── web/            # React: components, context, lib, routes (editor-2d, editor-3d, visor)
├── db/                 # README-DB.md e init.sql
├── docs/               # documentación final, manual, bitácora, uso de IA, API, diagramas
│   └── historico/      # documentos de hitos anteriores, sin cambios
├── scripts/            # api-smoke.ps1
└── packages/shared/    # tipos, geometría, clasificación, navegación 3D y validaciones
```

## Instalación y ejecución

### Requisitos

- Node.js LTS y Corepack, y pnpm 10.12.4 (se activa con Corepack).
- Azure Functions Core Tools v4 para ejecutar la API localmente.
- Un servidor MySQL accesible para la API (el de desarrollo en Azure o uno local). La web puede ejecutarse sin base de datos.

En un PC de la universidad sin permisos de administrador, sigue la [guía de instalación portátil](docs/instalacion-portatil.md).

### Preparar el entorno (Windows, PowerShell)

```powershell
corepack enable pnpm
corepack prepare pnpm@10.12.4 --activate
pnpm install --frozen-lockfile
Copy-Item .env.example .env
Copy-Item apps/api/local.settings.json.example apps/api/local.settings.json
```

Configura `DATABASE_URL` (cadena MySQL; para Azure se agrega el parámetro de TLS de [`db/README-DB.md`](db/README-DB.md)) y un `SESSION_SECRET` de al menos 32 caracteres. Prisma lee `apps/api/.env` y Azure Functions Core Tools lee `apps/api/local.settings.json`, por lo que `DATABASE_URL` debe estar en ambos. Esos archivos son locales y no se versionan; no copies credenciales a código, documentación ni capturas, ni imprimas los valores de la configuración de la Function App.

**Acceso al servidor de Azure:** el firewall solo acepta rangos de IP autorizados. Las credenciales se piden a quien administra el servidor por un canal privado. El servidor consume crédito de Azure for Students mientras esté encendido.

### Base de datos

```powershell
pnpm db:generate     # genera el cliente de Prisma
pnpm db:migrate      # aplica las migraciones versionadas (prisma migrate deploy)
```

Las migraciones `20261110120000_init_users_projects` y `20261117120000_add_share_links` ya están aplicadas en Azure. No ejecutes migraciones sobre una base compartida sin autorización.

### Ejecutar la web

```powershell
pnpm dev:web
```

Vite muestra la dirección (normalmente `http://localhost:5173`). `iniciar-app.bat` hace lo mismo con un doble clic y elige el destino del proxy `/api`: usa la API local si hay una escuchando en `localhost:7071` y, si no, el sitio publicado. `iniciar-app.bat web-remoto` fuerza el backend publicado y `iniciar-app.bat web-local` fuerza la API local; en desarrollo el proxy elimina el `Domain` y el atributo `Secure` de la cookie para que `http://localhost` pueda guardarla. También se puede fijar otro destino con `VITE_API_PROXY_TARGET`.

Para recorrer la interfaz sin API ni MySQL: `$env:VITE_AUTH_MODE="test"; pnpm dev:web`. Es solo para desarrollo, simula la sesión y no guarda nada en el servidor.

### Ejecutar la API

```powershell
pnpm --filter api build   # compila TypeScript a apps/api/dist
pnpm dev:api              # levanta Azure Functions en el puerto 7071
```

La compilación es obligatoria: `func start` carga las funciones desde `apps/api/dist`, que no se versiona. Si no puedes instalar Core Tools, `iniciar-app.bat api` compila y ejecuta la API con la copia portátil de `tools/func`. El análisis de fotos con Gemini se controla con `PHOTO_ANALYSIS_ENABLED` y requiere `GEMINI_API_KEY` solo si se activa; nunca escribas la clave en el repositorio.

La comprobación de salud es `GET http://localhost:7071/api/health` y no consulta la base de datos. Los cuerpos JSON están limitados a 1 000 000 de caracteres y la web limita los planos a 1 MB. Para orígenes distintos al proxy local, declara la web en `CORS_ORIGINS` y usa `SESSION_COOKIE_SAME_SITE=None` con HTTPS; en producción no hace falta porque web y API comparten origen.

### Verificaciones

```powershell
pnpm test
pnpm typecheck
pnpm --filter web build
```

El build web puede advertir sobre paquetes grandes; esa advertencia no significa que la compilación haya fallado.

## Manual rápido

- **Comprador:** abrir el enlace `/ver/<código>` recibido, elegir «Primera persona» y moverse con el joystick (celular) o con las flechas (computador). No requiere cuenta.
- **Inmobiliaria:** crear cuenta, elegir una tipología en «Empezar», editar, esperar «Guardado» y usar «Compartir» para generar el enlace (se muestra una sola vez; se puede revocar).
- **Fallas más frecuentes:** «Error al guardar» (reintentar o volver a iniciar sesión), «enlace no disponible» (generar uno nuevo) y errores de API o base de datos al instalar (compilar la API, completar `DATABASE_URL` y autorizar la IP en el firewall). Detalle en el [manual](docs/manual-usuario.pdf).

## Privacidad, alcance y licencias

Los proyectos y planos se guardan en la API y MySQL; las versiones locales anteriores pueden importarse desde la pantalla de inicio. Las fotos de referencia de los muebles se guardan incrustadas en el plano y las ve quien tenga el enlace compartido: no subas imágenes con personas, documentos o direcciones reales. Con la configuración entregada, las fotos para reconocer muebles se procesan solo en el navegador. Las pruebas usan datos ficticios. El análisis de datos personales (Ley 21.719) está en la documentación final.

El reconocimiento desde foto propone muebles y ubicaciones aproximadas; no reconstruye el espacio ni mide. La alta manual de muebles está pausada (`manualFurniture: false`). La altura mínima de muro de 2,30 m es una referencia orientativa de la OGUC que advierte sin bloquear.

El paquete declara `UNLICENSED`: este repositorio no concede una licencia abierta para el código propio. Las dependencias y recursos de terceros conservan sus licencias y avisos.