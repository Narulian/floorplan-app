# Onboarding — Nuevo integrante de Floorplan Studio (INGT1003)

> Este documento está escrito para pegarse completo como primer mensaje a Claude Code (o Copilot) en la carpeta del repositorio, después de clonarlo. Resume el estado real del proyecto para que el nuevo integrante (y su IA) se pongan al día sin perder contexto.

---

## 0. Cómo usar este documento

1. Clona el repo: `git clone https://github.com/Narulian/floorplan-app.git`
2. Abre la carpeta en VS Code con la extensión de GitHub Copilot instalada.
3. Pega este documento completo como primer mensaje a Claude Code / Copilot.
4. Adjunta los archivos que el integrante original te pase (lista en la sección 9).
5. Pide que te explique el estado actual y cuál es tu primer bloque de trabajo antes de tocar código.

---

## 1. Identidad del proyecto

- **Nombre del producto:** Floorplan Studio (nombre genérico del paquete: `floorplan-app`).
- **Repositorio:** https://github.com/Narulian/floorplan-app (privado, con acceso de lectura al docente).
- **Ramo:** INGT1003 — Arquitectura de Desarrollo (Móvil y Web), Universidad Mayor, 2º semestre 2026.
- **Docente:** Prof. Carlos Muñoz S.
- **Equipo:** 2 integrantes (Narulian + nuevo miembro). Trabajo individual aplicado con factor individual por historial de commits.
- **Dominio:** corredores de propiedades y diseñadores de interiores (B2B).
- **Promesa en una frase:** "Arma en minutos un plano 2D y 3D de un espacio, sin equipos especiales, y muéstralo a tu cliente."

## 2. Stack técnico (no negociable)

| Capa | Tecnología |
|---|---|
| Web | React + TypeScript + Vite + react-three-fiber (Three.js) + react-konva (Canvas 2D) |
| Backend | Azure Functions (Node/TypeScript) + Prisma (ORM) — monolito, todas las rutas bajo `/api/v1/...` |
| Base de datos | MySQL 8.x + Prisma ORM; DataGrip como cliente. Servidor MySQL **aún no creado**; esquema inicial y migración ya versionados |
| Almacenamiento | Azure Blob Storage (fotos de muebles) |
| Móvil | Expo (React Native + TypeScript) — esqueleto, sin funcionalidad real todavía |
| Compartido | `packages/shared` (tipos y geometría pura) |
| Monorepo | pnpm workspaces (`pnpm-workspace.yaml`) |
| IA en cliente | TensorFlow.js + COCO-SSD (detección de muebles desde foto, 100% en el navegador) |

Credenciales siempre en variables de entorno (`.env`, nunca commiteado). `.env.example` en la raíz con valores ficticios.

## 3. Arquitectura por capas (criterio de evaluación explícito)

Ruta/controlador → lógica de negocio → acceso a datos, siempre en ese orden. El controlador NUNCA contiene lógica de negocio ni hace consultas directas a la BD. La capa de datos NUNCA se llama directamente desde la ruta.

## 4. Estructura del repositorio

```
floorplan-app/
├── apps/
│   ├── web/          # editor React (Vite) — aquí vive el prototipo del Hito 1
│   ├── api/          # Azure Functions + Prisma (rutas, servicios y repositorios)
│   └── mobile/       # Expo (esqueleto)
├── packages/
│   └── shared/       # tipos + geometría pura (funciones testeadas con Vitest)
├── db/               # init.sql (DDL para DataGrip) + documentación de la base
├── docs/             # bitácora, uso de IA, mapa del producto, diagrama, propuesta
├── .env.example
├── .gitignore
├── pnpm-workspace.yaml
├── README.md
└── iniciar-app.bat   # lanzador de un clic (Windows)
```

## 5. Estado actual (qué ya existe y funciona)

**Hito 1 — prototipo navegable (completado y verificado):**
- Onboarding nuevo: pantalla de inicio con "Tutorial" y "Empezar".
- "Empezar" ofrece dos caminos: generar a partir de una foto, o canvas en blanco.
- El plano de ejemplo se mantiene como enlace secundario ("Cargar plano de ejemplo (demo)").
- Editor 2D: dibujo de paredes con snapping 0°/45°/90°, división y fusión automática de recintos al agregar/borrar muros compartidos, deshacer/rehacer, bloqueo de elementos (tecla E), modos Q/W/E, Enter (cerrar pared) y Escape (cancelar).
- Vista 3D: extrusión automática de muros, cámara orbital y primera persona, muebles como cajas con proporciones reales, arrastre de muebles, panel de detalle (color, nota, foto).
- Clasificación automática de habitaciones (detectRoomType) y etiquetas 3D.
- Detección de muebles desde foto (COCO-SSD en el navegador): identifica categoría, recorta imagen, estima color, crea muebles en posición inicial aproximada.
- Validación normativa OGUC (altura mínima de muros 2,30 m) con aviso no bloqueante.
- Iconos representativos de muebles en 2D.

**Infraestructura:**
- Monorepo pnpm con 4 workspaces (web, api, mobile, shared).
- Geometría pura movida a `packages/shared` y testeada (20 tests con Vitest, todos pasan).
- `pnpm -r typecheck` y `pnpm --filter web build` pasan. `pnpm audit` sin vulnerabilidades conocidas.
- Bitácora de decisiones y documento de uso de IA en `docs/`.

**Integración web–API (Hito 3, verificada en local):**
- Registro, inicio y cierre de sesión contra la API; sin `GET /auth/me` exitoso no se muestra la aplicación.
- Cada proyecto web se guarda como `Project` + `Plan` en MySQL, con autoguardado (600 ms) y recuperación al recargar.
- CORS con lista explícita de orígenes (`CORS_ORIGINS`) y aislamiento por usuario: un recurso ajeno responde `404`.

**Documentación del Hito 1 (en progreso):**
- Propuesta comercial (Word/PDF en preparación).
- Mapa del producto y diagrama de arquitectura (exportados como PNG).
- README actualizado con el nuevo flujo de inicio.

## 6. Lo que NO está hecho (siguientes hitos)

- **Hito 2 (backend):** implementado y verificado contra el servidor real. La API expone registro, inicio y cierre de sesión, consulta de la sesión actual y CRUD de proyectos y planos (14 endpoints de negocio más el health check), con contraseñas en bcrypt, sesión en cookie `HttpOnly` con JWT firmado y aislamiento por usuario (404 si el recurso es ajeno). Las 33 comprobaciones de integración pasan contra Azure MySQL. Lo que falta es que la web consuma la API (Hito 3) y el despliegue de la API en Azure.
- **Base de datos MySQL:** creada en Azure Database for MySQL 8.4 (servidor flexible, Chile Central, Burstable B1ms, 20 GiB). La base `floorplan` tiene aplicada la migración inicial. El detalle de configuración y verificación está en `db/README-DB.md`; el DDL manual, en `db/init.sql`.
- **Hito 3 (integración):** implementado y verificado el flujo principal en local. La web exige sesión (`GET /auth/me`), guarda cada proyecto como `Project` + `Plan` con autoguardado contra la API y lo recupera al recargar; el aislamiento entre usuarios se comprobó en el navegador. La API aplica CORS con lista explícita de orígenes (`CORS_ORIGINS`). Lo que falta es el despliegue en Azure, el manual, el video y los PNG del mapa y del diagrama.
- **App móvil (Expo):** solo esqueleto, sin medición manual asistida.
- **Tests:** 20 tests de geometría y plantillas en `shared`; la API se verifica con un guion de integración manual contra Azure (33 comprobaciones), todavía no versionado como suite automatizada.
- **Limitaciones de seguridad:** no hay límite de intentos de login, recuperación de contraseña ni revocación de sesión; el logout solo borra la cookie.

## 7. Reglas de trabajo (no negociables)

1. **Archivos ≤ ~500 líneas.** Si se supera, dividir por responsabilidad.
2. **Capas estrictas:** ruta → negocio → datos, sin saltarse.
3. **Credenciales fuera del código:** siempre en `.env`, nunca commiteado.
4. **Commits pequeños y frecuentes**, una rama por funcionalidad, unión por pull request.
5. **Cookies encriptadas** si se usan, con flags httpOnly, secure, sameSite.
6. **Nunca datos personales reales** en seeds, tests o ejemplos.
7. **Declarar uso de IA** en `docs/uso-ia.md` (herramienta, parte, verificación).
8. **Cualquier integrante debe poder explicar cualquier parte del código.**

## 8. Decisiones de producto ya tomadas (no las cuestiones)

- Monolito (un solo Azure Function App), no microservicios.
- Monetización: suscripción mensual con plan gratuito, pago Pro y plan Equipo. El cobro real se deja para después del semestre; en el Hito 1 solo se diseña y justifica.
- Muebles como formas simples (cajas con proporciones reales), no modelos 3D detallados.
- Método principal de medición: manual asistido con huincha. Foto + objeto de referencia como complemento. Sin ARCore/Depth API para el MVP.
- Precisión objetivo: ±5 cm (a validar en Hito 3).
- Dispositivos de prueba: Vivo V2332 y Redmi 9 (Android, sin ARCore).

## 9. Archivos que el integrante original te va a pasar

Pide al integrante original que te entregue estos archivos (los adjunta en el chat):

- `docs/bitacora-decisiones.md` — historial de decisiones (contexto de por qué se hizo cada cosa).
- `docs/uso-ia.md` — declaración de uso de IA.
- `docs/mapa-producto.md` + `mapa-producto.png` — mapa del producto.
- `docs/diagrama-arquitectura.md` + `diagrama-arquitectura.png` — arquitectura por capas.
- `docs/propuesta-comercial-hito1.md` (o `.docx`) — propuesta comercial del Hito 1.
- `docs/plan-validacion-usuarios.md` — kit de pruebas de usabilidad.
- `README.md` — instrucciones de instalación y estructura.
- `iniciar-app.bat` — lanzador de un clic (Windows).
- `.env.example` — variables de entorno de ejemplo.

## 10. Bugs y pendientes conocidos (no los ignores)

1. **Error de consola de React** al terminar el flujo de "agregar desde foto" (desmontar una raíz durante el renderizado). La navegación sí llega a `/editor-3d`, pero el error queda pendiente de investigar.
2. **`sameOutline`** solo reconoce contornos con el mismo orden cíclico, no el inverso. `addRoom` lo usa para detectar duplicados.
3. **Vista 2D se reencuadra** (80 → 110 px/m) al cerrar la primera habitación.
4. **Panel "Capas"** (Muros, Mobiliario, Aberturas) parece tener interruptores pero no hace nada; "Aberturas 0" anuncia una función inexistente.
5. **Página "Tutorial"** es un placeholder ("Próximamente"). Falta contenido.
6. **Drag de muebles en 2D** y **arrastre de muros** tienen bugs conocidos (ver bitácora).
7. **Foto real para detección de muebles:** solo se probó con un SVG sintético en una ronda; otra ronda manual sí identificó bien.

## 11. Tu primer bloque de trabajo sugerido

Antes de tocar código, haz esto:

1. Clona el repo, instala dependencias (`pnpm install`) y levanta la app (`pnpm dev:web` o doble clic en `iniciar-app.bat`). Recorre las 3 pantallas y el flujo de foto.
2. Lee `docs/bitacora-decisiones.md` completo para entender las decisiones tomadas.
3. Corre los tests y el build: `pnpm --filter @floorplan/shared test`, `pnpm -r typecheck`, `pnpm --filter web build`.
4. Elige uno de los pendientes de la sección 10 (recomiendo empezar por el error de consola de React o por el panel de Capas) y pídele a Claude Code que lo resuelva con un commit pequeño y una prueba manual.
5. Siempre: commit pequeño, prueba en el navegador, y entrada en la bitácora antes de pasar al siguiente cambio.

## 12. Preguntas para hacerle al integrante original antes de empezar

- ¿Qué nombre final quedó para el producto? (Hoy aparecen "Floorplan Studio" y "floorplan-app".)
- ¿El cliente principal son diseñadores de interiores o corredores de propiedades?
- ¿El cliente móvil sigue dentro de la promesa del Hito 3 o pasa a "si el tiempo lo permite"?
- ¿Las cifras de la propuesta comercial ya se verificaron contra sus fuentes?
- ¿Dependabot está activado en GitHub?
- ¿Hay algún branch en curso o trabajo sin commitear que deba saber?

---

**Fin del onboarding.** Si algo no cuadra con lo que ves en el repo, confía en el repo y en la bitácora: este documento es una fotografía del estado al momento de escribirlo.