# Registro de uso de IA

> Formato de fechas: **DD-MM-AAAA** (día-mes-año). Las sesiones van de la más reciente a la más antigua.

Este registro declara qué herramientas de IA se usaron en el proyecto, para qué y cómo se verificó lo producido. Se actualiza en cada sesión de trabajo, no al final del semestre.

## Responsabilidad y criterio de verificación

- El equipo (Narulian y FSUni) define el alcance, decide qué se acepta y es responsable de lo entregado. Ambos integrantes deben poder explicar el material del repositorio en la defensa.
- Las entradas históricas que mencionan que Narulian era el único integrante corresponden al estado anterior a la incorporación de FSUni.
- Ninguna salida de IA se da por correcta por sí sola. En cada entrada se distingue entre verificación **ejecutada por el estudiante** y verificación **reportada por la herramienta**. Lo que no se ejecutó se declara como no verificado.
- Un diagnóstico del editor sin errores no sustituye a `pnpm test`, `pnpm -r typecheck` ni `pnpm --filter web build`.

## Herramientas utilizadas

| Herramienta | Para qué se usó | Acceso al repositorio |
|---|---|---|
| GitHub Copilot (VS Code) | Escribir y modificar código y documentación del repositorio; auditoría de solo lectura | Sí: lee y edita archivos del workspace. En algunas sesiones no pudo ejecutar Node ni pnpm |
| Claude (claude.ai, chat) | Redactar prompts para Copilot; revisar y diagnosticar código y resultados pegados; redactar los documentos del Hito 1; revisión de seguridad de dependencias; análisis de alcance | No. Solo ve lo que el estudiante pega o adjunta; no ejecuta el proyecto ni modifica el repositorio |
| Gemini | Redacción de prompts, diagnóstico de errores de entorno y redacción de entradas de bitácora y registro de IA | No. Solo recibe fragmentos de código, errores de consola o documentos pegados por el estudiante |
| OpenCode (agente de IA) | Configurar y verificar la base de datos del Hito 2: guía del portal de Azure, archivo de conexión local, ejecución de migraciones y diagnóstico de conectividad | Sí: lee y edita archivos del workspace y ejecuta comandos en el equipo del estudiante (Node portátil y pnpm incluidos) |

## Sesiones con OpenCode (agente de IA)

### 22-11-2026 — Publicación conjunta y diagnóstico de la ventana no detectada (OpenCode)

- **Solicitud:** el usuario reportó que la ventana de su foto seguía sin reconocerse y autorizó expresamente publicar la API y la web.
- **Diagnóstico ejecutado:** `iniciar-app.bat` levanta la web en local pero deja `/api` apuntando al backend desplegado si no hay API en `localhost:7071`. Antes de esta publicación ese backend tenía el prompt antiguo (sin `ventana`/`puerta` ni `pared`) y el bug de JSON, por lo que Gemini caía al respaldo COCO-SSD; COCO no tiene clase `window`. La web pública tampoco incluía las categorías nuevas. Por tanto el comportamiento observado era consecuencia del despliegue atrasado, no de la Fase 1.
- **Generado o ajustado:** no se cambió código. Se publicó la API con build remoto de Oryx desde una carpeta temporal fuera del repo, sin `.env`, `local.settings.json` ni dependencias de workspace; el paquete compartido se incluyó precompilado como dependencia `file:`. Se publicó la web con `swa deploy --env production` sin incluir `--api-location`, porque la Function App ya está vinculada al SWA. El `.env` que creó el CLI de SWA con identificadores de suscripción/inquilino se eliminó después.
- **Verificación ejecutada:** publicación de la API con `exit=0`, build remoto correcto y **21 funciones** registradas, incluida `photoAnalysis`; `GET /api/health` → `200` y `POST /api/v1/photo-analysis` sin sesión → `401`. La web se publicó con `exit=0` y el hash del bundles principal remoto coincide con `apps/web/dist` local. El primer intento de publicar la API falló por un BOM UTF-8 en el `package.json` temporal; se corrigió y la repetición salió bien.
- **No verificado:** repetir la prueba con la foto real después del deploy; la sesión del navegador de pruebas había expirado y se necesita que el usuario inicie sesión en la pestaña abierta. No se ejecutó el smoke completo para no dejar más usuarios `@fsuni.test` en la base de desarrollo.

### 21-11-2026 — Fase 1: ventanas y puertas desde la foto (OpenCode)

- **Solicitud:** el usuario preguntó si Gemini podía entrenarse para crear muebles y ventanas visibles en la foto, o si convenía un agente propio. Se acordó empezar por orden con la Fase 1: detectar aberturas y asignarles pared, sin fine-tuning.
- **Diagnóstico ejecutado:** el catálogo compartido no tenía `ventana` ni `puerta`, el esquema de Gemini solo devolvía muebles y el botón «Aberturas 0» era un contador fijo; `Walls3D` dibujaba muros completos. Esto último se deja para la Fase 2.
- **Generado o ajustado:** se añaden `ventana` y `puerta` al catálogo (1,2 × 1,2 × 0,12 m y 0,9 × 2,05 × 0,12 m) y el campo `pared` (`fondo`, `izquierda`, `derecha`, `frente`) al contrato. El prompt pide esas categorías solo para aberturas de pared, no para puertas de armario. La web deduce `pared=fondo` si falta, ancla la abertura al muro indicado, la gira para que mire al interior y muestra un selector de pared en la revisión humana solo para categorías de pared. El objeto guardado conserva `rotation`. Se añaden geometrías procedurales de ventana y puerta en 3D.
- **Verificación ejecutada:** `pnpm --filter @floorplan/shared build`, `pnpm test` → **70/70** (53 compartidos + 17 web), `pnpm -r typecheck` → 4/4 y `pnpm --filter web build` correctos. Nuevas pruebas: normalización de aberturas con pared declarada, mapeo por etiqueta, tamaños y anclaje/rotación en pared izquierda y frontal. `docs/api.md` describe `pared`.
- **No verificado:** que Gemini devuelva aberturas con la nueva categoría (la API publicada no tiene este código) y la revisión visual del usuario. La Fase 2 — huecos reales en 2D y segmentos de muro en 3D — sigue pendiente. No se publicó nada.

### 21-11-2026 — Módulo de cocina con hueco para microondas (OpenCode)

- **Solicitud:** tras revisar la ubicación, el usuario precisó que el objeto detectado como «alacena» no es una despensa: tiene dos puertas arriba, una apertura donde va el microondas y una base inferior que continúa hacia el fregadero.
- **Diagnóstico ejecutado:** `ProceduralFurniture.tsx` dibujaba ese objeto con `CabinetGeometry` (dos puertas genéricas), sin hueco para el microondas, y el prompt de Gemini solo ofrecía `alacena` y `mueble`, por lo que la respuesta real se clasificó como `alacena` (`mueble alacena de cocina`).
- **Generado o ajustado:** se añade la categoría `modulo-cocina` al catálogo compartido, con nombre «Módulo de cocina», tamaño 1,6 × 2,2 × 0,6 m y reconstrucción por etiqueta. El prompt pide esa categoría para el mueble alto con puertas superiores y hueco para microondas, y reserva `alacena` para despensas estrechas sin ese hueco. La nueva geometría procedural dibuja la base con puertas y encimera a 0,92 m, el hueco abierto a esa altura y las dos puertas superiores; la encimera de la base queda a la misma altura que el objeto `fregadero` para que visualmente continúe hacia él. `docs/api.md` describe la categoría nueva.
- **Verificación ejecutada:** `pnpm --filter @floorplan/shared build`, `pnpm test` → **68/68** (52 compartidos + 16 web), `pnpm -r typecheck` → 4/4 y `pnpm --filter web build` correctos. Pruebas nuevas: reconstrucción de la etiqueta, tamaño del módulo, conservación del orden módulo→microondas y altura del microondas sobre la base. Se insertó un objeto `modulo-cocina` en el proyecto de prueba «Departamento Estudio» y el editor 3D lo cargó con «Mobiliario 10» y sin errores en consola.
- **No verificado:** revisión visual del usuario en 2D/3D con la foto real y respuesta de Gemini con la categoría nueva; la API desplegada sigue sin el fix de JSON ni este catálogo. No se publicó nada.

### 21-11-2026 — Ubicación semántica de muebles a partir de la foto (OpenCode)

- **Solicitud:** el usuario indicó que los modelos 3D seguían «revueltos» y aportó un análisis de la misma foto de cocina con zonas concretas: zona de cocción a la izquierda, mueble modular al fondo/centro-derecha, estantería a la derecha y alfombra en primer plano.
- **Diagnóstico ejecutado:** mapeo del pipeline completo. `usePhotoFurnitureDetection.ts` convierte cada recuadro en un centro normalizado y `photoPlacement.ts` lo proyectaba directamente sobre el rectángulo envolvente del recinto; después buscaba el hueco libre más cercano con una rejilla de 0,2 m. No había noción de pared, altura ni capas, y los objetos colgados competían por el mismo hueco que los de suelo.
- **Generado o ajustado:** el contrato compartido incorpora `nivel` (`suelo`/`encimera`/`pared`) y `profundidad` (`fondo`/`media`/`primero`), con deducción automática cuando el proveedor no los devuelve. El prompt de Gemini pide esos campos, respeta el orden izquierda→derecha y aclara que una cocina o mueble apoyado en la pared es `fondo` aunque aparezca en la parte media de la imagen. `photoPlacement.ts` conserva la coordenada horizontal de la foto a lo largo de la pared del fondo, coloca los objetos de `pared` y `encimera` a esa pared y a su altura real, separa capas para que una campana pueda estar sobre la estufa, y limita la búsqueda a la franja de profundidad declarada. Las respuestas sin los campos nuevos mantienen el mapeo antiguo. `docs/api.md` describe el contrato ampliado.
- **Verificación ejecutada:** `pnpm test` → **66/66** (51 compartidos + 15 web), `pnpm -r typecheck` → 4/4 y `pnpm --filter web build` correctos. Pruebas nuevas: anclaje a pared, separación por capas, conservación del orden y objeto en primer plano. Llamada directa a Gemini con el prompt ampliado y la foto de la cocina: `200`/`STOP`, 5 objetos con orden izquierda→derecha (campana y estufa en `x≈290`, alacena en `660`, microondas en `776`, estantería en `964`) y campana/microondas como `pared`/`encimera` en `fondo`. En el navegador, con la API aún antigua, la web cayó a COCO pero situó el microondas en la pared del fondo (`z=0.24`) y a altura de encimera (`y=1.095`).
- **No verificado:** la revisión final del usuario con la disposición completa de Gemini en pantalla. La API desplegada todavía no incluye ni el fix de JSON ni estos campos, aunque la web los deduce igualmente de la categoría y del recuadro. No se publicó nada.

### 21-11-2026 — Error de proxy en el servidor local de Vite (OpenCode)

- **Solicitud:** el usuario reportó `ECONNREFUSED` en `/api/v1/projects` y `/api/v1/auth/me` y el mensaje «No pudimos comprobar tu sesión» al iniciar la app en `localhost:5174`.
- **Diagnóstico ejecutado:** había dos servidores Vite activos: `5173` iniciado con `VITE_API_PROXY_TARGET` apuntando al backend desplegado y `5174` con el proxy por defecto a `localhost:7071`, que no estaba levantado. `/api/health` en `5173` devolvió `200` y la pantalla de acceso cargaba correctamente.
- **Generado o ajustado:** el usuario aclaró que debe usar `iniciar-app.bat` sí o sí, así que se corrigió el lanzador para detectar si hay API local en `7071` y, si no, usar automáticamente el backend desplegado. Se mantuvieron `web-remoto` y `web-local` para forzar el destino.
- **Verificación ejecutada:** ejecutar `iniciar-app.bat` sin argumentos mostró el mensaje del backend desplegado; `/api/health` → `200` y la pantalla de inicio cargó con la sesión activa en `http://localhost:5173`.
- **No verificado:** la repetición por el usuario desde su propia terminal después del cambio.

### 21-11-2026 — Diagnóstico de la llamada real a Gemini (OpenCode)

- **Solicitud:** el usuario confirmó que aplicó `GEMINI_API_KEY` y que la app seguía sin avanzar.
- **Diagnóstico ejecutado:** el nombre del ajuste `GEMINI_API_KEY` ya aparece en `floorplan-api-fsuni`. Con una sesión real, `POST /api/v1/photo-analysis` con la foto de cocina devolvió `502` con «El proveedor de IA devolvió un JSON inválido». Una llamada directa a Gemini con la misma clave (sin mostrarla) mostró que el modelo `gemini-3.6-flash` terminaba con `MAX_TOKENS`: `temperature: 0.2` activa razonamiento interno y `maxOutputTokens: 2048` cortaba el JSON antes de cerrarlo. También se comprobó que `gemini-2.5-flash` ya no está disponible para cuentas nuevas y que `gemini-3.8-flash` respondió `503` por demanda temporal.
- **Generado o ajustado:** en `packages/shared/src/photoAnalysis.ts` se quitó `temperature`, se elevó `maxOutputTokens` a `8192`, `extractPhotoAnalysisText` ahora descarta partes de razonamiento y elige la última parte que sea JSON válido, y el prompt pide separar la encimera de la alacena y devolver solo códigos hexadecimales en los colores. Se agregaron pruebas para esos casos. El ajuste temporal `GEMINI_MODEL` se restauró a `gemini-3.6-flash`.
- **Verificación ejecutada:** diagnóstico HTTP ejecutado contra Gemini con la clave leída desde Azure en memoria. Con el payload corregido y la foto real, Gemini devolvió `200`/`STOP` y un JSON válido con 6 objetos: estufa, campana, mueble de cocina, alacena superior, microondas y estantería auxiliar. Localmente: `pnpm test` → **64/64**, `pnpm -r typecheck` → 4/4 y `pnpm --filter api build` correctos.
- **No verificado:** aún no se repitió la llamada con el código corregido desplegado; tampoco hay prueba en celular físico. **Se necesita aprobación explícita antes de publicar la API corregida.**

### 21-11-2026 — Corrección del destino posterior al inicio de sesión (OpenCode)

- **Solicitud:** el usuario reportó que, después del error de sesión, la app no le permitía avanzar aunque había iniciado sesión.
- **Diagnóstico ejecutado:** la API devolvía `200` en `/api/v1/auth/me` y `/api/v1/projects` con la cookie de la cuenta de prueba; entrando manualmente a `/` se veía el inicio autenticado. El fallo estaba en `AuthScreen.tsx`: al expirar la sesión desde `/login`, se guardaba ese mismo path como destino y el login volvía a él.
- **Generado o ajustado:** `destination()` ahora ignora `/login` y `/register` y devuelve `/` cuando el destino guardado es una pantalla de autenticación.
- **Verificación ejecutada:** `pnpm -r typecheck` (4/4) y `pnpm --filter web build` correctos. En navegador, logout → login desde `/login` → URL final `/` con la pantalla de inicio y el nombre del usuario visible.
- **No verificado:** la repetición en el celular del usuario; `GEMINI_API_KEY` sigue sin aparecer en los ajustes de la Function App.

### 21-11-2026 — Publicación de Gemini y corrección del despliegue de la API (OpenCode)

- **Solicitud:** el usuario aprobó desplegar la web y la API con el código de Gemini y confirmó haber guardado la clave en Azure, pero pidió ayuda para ubicar el ajuste porque no lo encontraba en la pantalla de *Configuración*.
- **Diagnóstico ejecutado:** el primer `swa deploy` terminó correctamente, pero la API publicada con artefactos construidos en Windows no registró funciones: el paquete no incluía el cliente Prisma generado para Linux y `/api/health` devolvió `404`. La comprobación de nombres de ajustes en `floorplan-api-fsuni` tampoco encontró `GEMINI_API_KEY`.
- **Generado o ajustado:** no se cambió código del repositorio. Se preparó una carpeta temporal fuera del repo con el código de `apps/api`, el paquete compartido precompilado y un `package.json` sin dependencias de workspace; desde ahí se publicó con build remoto de Oryx.
- **Verificación ejecutada:** build remoto correcto con 21 funciones listadas, incluida `photoAnalysis`; `GET /api/health` → `200`; `POST /api/v1/photo-analysis` sin sesión → `401`; smoke completo contra el dominio público → **56/56**. Web y API quedaron publicadas en `https://delightful-plant-05955d71e.4.azurestaticapps.net`. No se mostró ni guardó la clave.
- **No verificado:** `GEMINI_API_KEY` no aparece entre los nombres de ajustes de la Function App, por lo que aún no se validó una respuesta real de Gemini; tampoco hay prueba en celular físico. Dos usuarios `@fsuni.test` creados por el smoke siguen en la base porque la limpieza local no pudo conectar con Azure MySQL por firewall.

### 21-11-2026 — Análisis de fotos con Gemini Flash y revisión humana (OpenCode)

- **Solicitud:** el usuario reportó que el microondas ya se reconoce, pero que no podía borrar objetos creados y que el detector no identifica encimeras, muebles a medida ni otros elementos de una cocina; pidió mejorar «por mucho» el análisis de imágenes antes de plantear la venta del producto.
- **Diagnóstico ejecutado:** COCO-SSD solo conoce un conjunto cerrado de clases y no describe encimeras, armarios a medida ni una escena completa. Añadir más traducciones locales era un parche, no una solución. El borrado de muebles ya se abordó en la entrada inmediatamente posterior de esta misma fecha.
- **Decisión con el usuario:** integrar **Gemini Flash** en el backend con salida JSON estructurada, mantener la revisión humana antes de aplicar y conservar COCO-SSD como respaldo. La credencial debe vivir como *app setting* de Azure Functions (`GEMINI_API_KEY`), nunca en el repositorio ni en el bundle web.
- **Generado o ajustado:**
  - `packages/shared/src/photoAnalysis.ts`: prompt, `responseSchema`, validador de petición y normalizador de la respuesta; convierte recuadros `0..1000` a posiciones normalizadas, valida categorías y colores y descarta objetos pequeños o solapados.
  - `packages/shared/src/photoFurniture.ts`: categorías `encimera` y `mueble`, nombres, tamaños y reglas de correspondencia; nuevas pruebas en `photoAnalysis.test.ts` y `photoFurniture.test.ts`.
  - `apps/api/src/functions/photoAnalysis.ts` y `apps/api/src/services/photo-analysis.service.ts`: ruta autenticada `POST /api/v1/photo-analysis`, clave enviada en `x-goog-api-key`, errores `503`/`502` sin exponer la clave ni el cuerpo de la respuesta del proveedor, y modelo configurable con `GEMINI_MODEL`.
  - `apps/web/src/lib/api/photoAnalysisApi.ts` y `usePhotoFurnitureDetection.ts`: reescalado de la foto a 1280 px antes de enviarla, timeout de 70 s, uso de los recuadros devueltos y respaldo automático a COCO si falla el servicio; `VITE_AUTH_MODE=test` omite la llamada de pago.
  - `FurnitureFromPhotoModal.tsx`: distingue `Gemini` de `COCO` en cada detección, muestra avisos y notas del modelo y mantiene la revisión antes de aplicar.
  - `FurnitureIcons.tsx` y `ProceduralFurniture.tsx`: representaciones 2D y 3D para `encimera` y `mueble`.
  - El paquete compartido ahora compila a JS para Node y expone una condición `source` para que Vite siga consumiendo TypeScript directamente; la API declara `@floorplan/shared` como dependencia de workspace.
- **Verificación ejecutada:** `pnpm -r typecheck` (4/4), `pnpm test` (64/64: 51 en `packages/shared` y 13 en `apps/web`), `pnpm --filter api build` y `pnpm --filter web build` correctos. Se verificó además la importación en Node del servicio compilado (`SERVICE_IMPORT_OK`) y el registro de la nueva función en `apps/api/dist/functions/photoAnalysis.js`. Con Azure Functions Core Tools portátil se listó `photoAnalysis: [POST] .../api/v1/photo-analysis`; `GET /api/health` devolvió `200` y `POST /api/v1/photo-analysis` sin sesión devolvió `401`. En una instancia limpia de Vite con `VITE_AUTH_MODE=test` se completó el registro local, la creación de un proyecto y la carga de `/editor-2d` sin errores de consola (`BROWSER_ERRORS=[]`).
- **No verificado en ese momento:** una respuesta real de Gemini porque todavía no había clave configurada; precisión con la foto de cocina del usuario; apariencia de los nuevos modelos en escena 3D; prueba en celular físico y despliegue. El despliegue se realizó después, según la entrada inmediatamente superior.

### 21-11-2026 — Permitir eliminar muebles ya creados (OpenCode)

- **Solicitud:** el usuario confirmó que el microondas ya se reconoce como tal, pero reportó que no puede eliminar objetos que la app creó con la foto.
- **Diagnóstico ejecutado:** existía borrado de muros y recintos, y el atajo `Supr` solo atendía esos casos; no había operación para quitar un `FurnitureItem` del plano ni botón en los paneles 2D/3D.
- **Generado o ajustado:** `removeFurnitureFromPlan` elimina un mueble de forma inmutable y respeta el bloqueo; `deleteFurniture` se expone desde `ProjectContext`; los editores 2D y 3D muestran **Eliminar mueble** y `Supr` también funciona sobre el mueble seleccionado.
- **Verificación ejecutada:** `pnpm -r typecheck` (4/4), `pnpm test` (57/57: 44 en `packages/shared` y 13 en `apps/web`) y `pnpm --filter web build` correctos, con la advertencia conocida de chunks mayores a 500 kB. En una instancia nueva de Vite, `http://localhost:5174/register` cargó sin errores de consola; la instancia antigua en `5173` seguía sirviendo un módulo compartido cacheado y debe reiniciarse.
- **No verificado:** la interacción táctil en celular físico y el resultado con la foto del usuario después de este cambio.

### 21-11-2026 — Ajuste del reconocimiento tras prueba con foto de cocina (OpenCode)

- **Solicitud:** el usuario probó la app con una imagen de cocina. Según su reporte, el microondas se reconoció como «Otro» y aparecieron dos detecciones que no eran muebles —probablemente frascos— que quedaron como cubos genéricos. Pidió ampliar el catálogo local y dejar de reconocer ese tipo de objetos pequeños. No pude visualizar las imágenes adjuntas desde este modelo; el diagnóstico se basa en el reporte escrito y en el análisis de la escena que el usuario pegó.
- **Diagnóstico ejecutado:** revisión de `usePhotoFurnitureDetection.ts` y `photoFurniture.ts`. COCO-SSD sí tiene las clases `microwave`, `oven` y `sink`, pero el mapa local no las traducía; cualquier clase no mapeada caía en `otro`, de modo que botellas, tazas o cubiertos se convertían en muebles. Además, el umbral único de `0.5` aceptaba detecciones dudosas y la revisión no mostraba la clase COCO original para corregirla.
- **Generado o ajustado:**
  - `packages/shared/src/photoFurniture.ts`: nuevas categorías `microondas`, `horno`, `fregadero`, `estufa`, `campana` y `alacena`; mapeo de `microwave`, `oven` y `sink`; umbrales por clase y funciones para ignorar clases no muebles.
  - `usePhotoFurnitureDetection.ts`: las predicciones sin categoría de mueble se descartan antes de crear recortes o posiciones; se aplica el umbral específico de cada clase.
  - `FurnitureFromPhotoModal.tsx`: la revisión muestra `COCO: <clase> · Confianza <n>%` y advierte que frascos, tazas y objetos pequeños se ignoran.
  - `ProceduralFurniture.tsx` y `FurnitureIcons.tsx`: modelos 2D y 3D para microondas, horno, fregadero, estufa, campana y alacena.
  - `photoFurniture.test.ts` y documentación: pruebas de mapeo, descarte de clases pequeñas, umbrales, tamaños y sustitución por tipo.
- **Verificación ejecutada:** `pnpm -r typecheck` (4/4), `pnpm test` (56/56: 43 en `packages/shared` y 13 en `apps/web`) y `pnpm --filter web build` correctos, con la advertencia conocida de chunks mayores a 500 kB. La recarga de `http://localhost:5173/register` no produjo errores de consola.
- **No verificado:** el resultado con la foto de cocina que reportó el usuario, la apariencia de los nuevos modelos en escena 3D y la prueba en celular físico. No se ejecutó `swa deploy`; el sitio desplegado sigue en la versión anterior.

### 21-11-2026 — Mejora del reconocimiento por foto (OpenCode)

- **Solicitud:** corregir los tres síntomas reportados: refrigeradores, camas y floreros mal modelados o no reconocidos; objetos detectados que se «sueltan» lejos de su lugar; y ausencia de sustitución cuando ya existe un mueble del mismo tipo.
- **Diagnóstico ejecutado:** revisión del flujo real en `apps/web/src/features/photo-detection/`. COCO-SSD sí distingue `refrigerator`, `vase` y `potted plant`, pero el mapa local solo traducía seis clases; la cama se creaba con ancho/profundidad intercambiados; el recuadro de la imagen se calculaba y descartaba; `addFurnitureToRoom` solo agregaba; y el grupo 3D sumaba la mitad de la altura a una geometría que ya nace desde el suelo.
- **Generado o ajustado:**
  - `packages/shared/src/photoFurniture.ts`: catálogo tipado de categorías, nombres y tamaños; traducción ampliada de COCO; correspondencia por tipo para reemplazo; supresión de recuadros muy solapados.
  - `packages/shared/src/floorplan/furniture.ts` y `apps/web/src/context/useProjectEdits.ts`: `applyFurnitureUpdatesInRoom` aplica altas y sustituciones en un solo `commit`, respetando muebles bloqueados y conservando el `id` del objeto reemplazado.
  - `apps/web/src/features/photo-detection/photoPlacement.ts`: la posición inicial se elige entre candidatos válidos cercanos al centro del recuadro detectado; excluye del cálculo los muebles que serán sustituidos y valida el contorno con tolerancia para puntos sobre las paredes.
  - `usePhotoFurnitureDetection.ts` y `FurnitureFromPhotoModal.tsx`: guardan el centro normalizado de cada detección, usan el catálogo compartido y construyen una sola lista de actualizaciones.
  - `ProceduralFurniture.tsx` y `FurnitureIcons.tsx`: modelos procedurales para refrigerador y florero, cama con una almohada y corrección de la altura del grupo 3D para apoyar los muebles en el suelo.
  - `README.md`, `docs/bitacora-decisiones.md` y pruebas unitarias nuevas para catálogo, reemplazo y ubicación.
- **Verificación ejecutada:** `pnpm -r typecheck` (4/4), `pnpm test` (54/54: 41 en `packages/shared` y 13 en `apps/web`) y `pnpm --filter web build` correctos, con la advertencia conocida de chunks mayores a 500 kB. Las pruebas nuevas cubren traducción de clases, tamaños, reemplazo por categoría, conservación de bloqueados, supresión de duplicados, ubicación guiada por el recuadro, exclusión de reemplazos y falta de espacio. La página `http://localhost:5173/register` se recargó sin errores de consola.
- **No verificado:** precisión con una foto real tomada con cámara, resultado perceptivo de los nuevos modelos en una escena 3D y prueba en celular físico. No se ejecutó `swa deploy` para este cambio.

### 21-11-2026 — Limitaciones reportadas en el reconocimiento por foto (OpenCode)

- **Solicitud:** el usuario reportó que refrigeradores, camas y floreros no están bien modelados, que algunos objetos detectados se ubican mal y que no se reemplazan cuando ya existe un mueble del mismo tipo.
- **Estado:** reporte del usuario durante el uso de la app; no fue reproducido ni verificado por el agente en esta sesión. No se modificó código de reconocimiento ni se ejecutaron pruebas específicas para este tema.
- **Registro:** en ese momento quedó como trabajo pendiente; fue abordado en la entrada superior de esta misma fecha.
- **No verificado:** causa real, alcance y corrección de los tres síntomas.

### 21-11-2026 — Arranque local con el backend desplegado (OpenCode)

- **Solicitud:** dejar la web local usable para iniciar sesión y crear cuenta cuando la MySQL de Azure no es alcanzable desde la red del equipo.
- **Diagnóstico ejecutado:** `iniciar-app.bat` levantó Vite en `5174` y el proxy `/api` devolvió `ECONNREFUSED` porque la API local no estaba corriendo. Se levantó la API (`/api/health` → `200`), pero `authRegister` y `authLogin` fallaron con `PrismaClientInitializationError: Can't reach database server at floorplan-dev-fsuni.mysql.database.azure.com:3306`; es una restricción de firewall/red, no una credencial inválida. No se creó ningún usuario con esos intentos.
- **Generado o ajustado:**
  - `apps/web/vite.config.ts`: el destino del proxy `/api` se puede override con `VITE_API_PROXY_TARGET` (por defecto sigue siendo `http://localhost:7071`) y el proxy adapta la cookie de sesión del backend desplegado para `localhost` (quita `Domain` y `Secure` solo en desarrollo).
  - `iniciar-app.bat`: nuevo modo `web-remoto`, que fija ese destino al origen desplegado y abre la web sin depender de la MySQL local.
  - `README.md` y `docs/instalacion-portatil.md`: documentan el nuevo modo y cuándo usarlo.
- **Verificación ejecutada por el estudiante:** `pnpm -r typecheck` (4/4), `pnpm test` (45/45: 35 en `packages/shared` y 10 en `apps/web`) y `pnpm --filter web build` correctos, con la advertencia conocida de chunks mayores a 500 kB. En `http://localhost:5173` se completó desde la interfaz el registro, la carga de proyectos (`200`), el cierre de sesión y un nuevo inicio de sesión (`200`), sin avisos de error ni errores de consola. Al inicio la cookie se descartaba por el `Domain` de Azure y el atributo `Secure`; tras adaptarla en el proxy el flujo funcionó. Se borraron 9 usuarios `@fsuni.test` creados durante la verificación; conteos finales: `users:1, projects:1, plans:0, shareLinks:0`. La regla temporal del firewall de Azure usada para la limpieza fue eliminada.
- **No verificado:** la prueba en celular físico sigue pendiente.

### 21-11-2026 — Procedimiento de prueba en celular y cierre documental (OpenCode)

- **Solicitud:** explicar cómo ejecutar la prueba del visor en un teléfono físico y actualizar los documentos que aún no reflejaban los cambios ya publicados.
- **Aclaración sobre el momento del registro:** los cambios de código del commit `9c78847` (reanudación de proyecto en los editores y corrección de hooks en `Furniture.tsx`) ya están registrados en esta sección y en `docs/bitacora-decisiones.md` con la fecha real de ejecución, 19-11-2026. Esta entrada no reescribe esa historia: añade lo que faltaba y corrige las afirmaciones que quedaron desactualizadas.
- **Generado o ajustado:**
  - `docs/prueba-celular.md`: procedimiento reproducible para abrir un enlace `/ver/:token` en un teléfono real sin sesión, comprobar el modo Orbital y Primera persona con joystick, y registrar modelo, navegador y resultado.
  - `README.md`: enlace al procedimiento y corrección de «la migración versionada» por «las migraciones versionadas».
  - `onboarding-nuevo-miembro.md`: la integración web–API ya no se describe solo como «verificada en local», y los PNG del mapa y del diagrama dejan de afirmarse como exportados cuando siguen pendientes.
  - `docs/uso-ia.md`: nueva casilla en el checklist para la prueba en celular físico.
- **Verificación ejecutada por el estudiante:** no se ejecutó ninguna prueba nueva en esta sesión; el código y el despliegue son los verificados el 19-11-2026 y registrados arriba. Los cambios de esta entrada son solo documentales, por lo que no requieren nuevo build ni deploy.
- **No verificado:** la prueba en celular físico. Sigue pendiente y debe ejecutarla el estudiante con un dispositivo real; el resultado del navegador headless en escritorio no la sustituye.

### 19-11-2026 — Reanudación del proyecto activo en los editores (OpenCode)

- **Solicitud:** corregir que *Compartir* estuviera deshabilitado al abrir `/editor-3d` por URL o recarga, y poner al día la documentación de base de datos y despliegue.
- **Generado o ajustado:**
  - `apps/web/src/hooks/useRestoreActiveProject.ts`: al entrar a un editor sin proyecto activo reanuda el más reciente cuando la lista ya cargó; se omite en modo de prueba local y cuando hay cambios sin guardar. Se usa en los editores 2D y 3D.
  - `apps/web/src/lib/projects/mostRecentProject.ts` y su prueba: selección determinista por `savedAt`, con desempate por id.
  - `apps/web/src/routes/editor-3d/Furniture.tsx`: se movió el `return null` después de todos los hooks. La verificación destapó el error de React #310 al cargar un plano con habitaciones; antes no se alcanzaba porque el editor arrancaba siempre vacío.
  - Documentación: `README.md`, `db/README-DB.md`, `docs/mapa-producto.md`, `prompt-app-planos-3d.md` y `onboarding-nuevo-miembro.md` dejan de afirmar que la API no está desplegada, que solo existe la migración inicial o que el visor público no está implementado.
- **Verificación ejecutada por el estudiante:** `pnpm -r typecheck` (4/4), `pnpm test` (45/45), `pnpm --filter web build` (con la advertencia conocida de chunks mayores a 500 kB) y `swa deploy` (`exit=0`). En el sitio desplegado, con un usuario y un proyecto ficticios, se entró directamente a `/editor-3d`: el proyecto se reanudó, *Compartir* quedó habilitado, el modal se abrió con el nombre correcto y `BROWSER_ERRORS=[]`. Los usuarios `@fsuni.test` se eliminaron al terminar.
- **No verificado:** el recorrido desde un celular físico.

### 19-11-2026 — Integración de los cambios del compañero (OpenCode)

- **Solicitud:** actualizar la carpeta con los cambios subidos por el compañero, analizar la compatibilidad con nuestro trabajo de enlaces compartidos y dejar un árbol funcional para publicar en `main`.
- **Generado o ajustado:**
  - `git fetch origin --prune` (`3f6f2d7` → `7b3ea87`) y `git rebase origin/main` de los cuatro commits locales, con la rama de respaldo `backup-before-merge-20261119`. No se copió un snapshot de GitHub sobre la carpeta.
  - Conflictos resueltos en `docs/api.md`, `docs/bitacora-decisiones.md`, `docs/uso-ia.md`, `App.tsx` y `SharedPlanScreen.tsx`, conservando las entradas nuevas de ambos y corrigiendo afirmaciones desactualizadas (“endpoint pendiente”, “sin despliegue”, “suite no versionada”).
  - Se conservó el visor del compañero en `/ver/:token` como ruta canónica; `/shared/:token` quedó como alias. Se mantuvieron el botón *Compartir*, `PrivateProviders` y el control táctil en el editor 3D.
  - Se eliminó el cliente público duplicado de `shareApi.ts` y el modal ahora genera URLs `/ver/...`.
- **Verificación ejecutada por el estudiante:** `pnpm install --frozen-lockfile`, `pnpm -r typecheck` (4/4), `pnpm test` (41/41), `pnpm --filter web build`, deploy con `swa deploy` (`exit=0`), smoke con **TOTAL=56 FALLOS=0** contra el dominio público y borrado de los usuarios `@fsuni.test`.
- **Verificación en navegador real (headless):** se creó un proyecto con un `FloorPlan` completo (habitación, muros y mueble), se generó un enlace y se abrió `/ver/:token` sin sesión. La API pública respondió `200` con `no-store`; el visor mostró el nombre de la propiedad y un lienzo 3D, sin errores de consola. Además, en la web desplegada se inició sesión, se pulsó *Compartir* en Inicio, se creó el enlace desde el modal y se comprobó que la URL generada usa `/ver/` y que el enlace queda activo. Todos los usuarios ficticios se eliminaron al terminar.
- **No verificado:** el recorrido del enlace desde un celular físico real (el control táctil sí tiene 7 pruebas unitarias y se comprobó que convive con el botón *Compartir* en el editor).

### 19-11-2026 — Integración web de enlaces compartidos

- **Solicitud:** conectar la web a los endpoints de gestión de enlaces públicos, con botón *Compartir* y vista 3D de solo lectura sin exigir sesión.
- **Generado o ajustado:**
  - `apps/web/src/lib/shares/shareApi.ts`: cliente tipado con `apiRequest`, validadores de respuesta y las operaciones crear/consultar/revocar. Sin `expiresAt` no se envía cuerpo en el `POST`. La lectura pública quedó en `sharedPlanClient.ts` para no duplicarla.
  - `apps/web/src/components/ShareModal.tsx`: estado del enlace, caducidad opcional, token mostrado una sola vez, copia al portapapeles y revocación. La URL copiada apunta a `/ver/:token`.
  - `apps/web/src/routes/SharedPlanScreen.tsx`: se conservó la versión del compañero en `/ver/:token`; `/shared/:token` quedó como alias. Usa `Scene3D` en modo solo lectura, `sharedPlanClient.ts` sin cookies y control táctil.
  - `apps/web/src/App.tsx`: las dos rutas públicas quedan fuera de `AuthProvider`/`ProjectProvider`; el resto se monta bajo `PrivateProviders` con un `Outlet`.
  - Botón *Compartir* en `HomeScreen` y en las barras superiores de `Editor2DScreen` y `Editor3DScreen`, deshabilitado en el modo de prueba local.
  - Estilos para el modal en `apps/web/src/styles.css`; la vista pública usa `sharedPlanScreen.css` del compañero.
- **Verificación ejecutada por el estudiante:** `pnpm -r typecheck` (4/4), `pnpm test` (31/31) y `pnpm --filter web build` correctos; deploy con `swa deploy` y salida `exit=0`; `GET /api/health` → `200`; `GET /shared/invalid-token` → `200` (SPA); `GET /api/v1/shared/invalid-token` → `400`. `scripts/api-smoke.ps1 -Base https://delightful-plant-05955d71e.4.azurestaticapps.net/api` → **56/56**, con borrado de los dos usuarios `@fsuni.test`. En navegador se comprobó que un token malformado y uno inexistente de 43 caracteres muestran su mensaje de error sin redirigir a `/login`.
- **Verificación reportada por la herramienta:** el asistente propuso los fragmentos y los comandos; los resultados anteriores son observaciones reales de esas ejecuciones.
- **Verificación añadida el 19-11-2026:** el flujo HTTP se amplió con navegador headless sobre el sitio desplegado. Un enlace válido con un `FloorPlan` real abrió `/ver/:token` sin sesión: la API devolvió `200` con `no-store`, el visor dibujó el lienzo 3D y mostró el nombre de la propiedad sin errores de consola. Además, se inició sesión en la web desplegada, se pulsó *Compartir* en Inicio y se creó el enlace desde el modal, comprobándose que la URL generada usa `/ver/` y que el enlace queda activo. Los usuarios ficticios se eliminaron al terminar. El detalle está en la sesión «Integración de los cambios del compañero (OpenCode)».
- **No verificado:** la apertura del enlace desde un celular físico real.

### 18-11-2026 — Despliegue en Azure bajo el mismo origen

- **Solicitud:** publicar la API y la web con credenciales de Azure for Students, paciente firewall y TLS del MySQL, verificar `/api/health` y pasar la URL base.
- **Generado o ajustado:** Function App Linux en `westus2` con build remoto, `postinstall: prisma generate` en `apps/api/package.json`, Static Web App en plan Standard vinculada con `az staticwebapp functions link`, y `apps/web/public/staticwebapp.config.json` para el enrutador SPA. Se corrigió `scripts/api-smoke.ps1` para rebobinar el stream de respuesta en los `404` detrás del proxy de SWA.
- **Verificación ejecutada por el estudiante:** inicio de sesión con `az login`; creación de recursos; firewall con `AllowAzureServices` y reglas de desarrollo; `require_secure_transport=ON` y TLS 1.2/1.3 confirmados; publicación de la API con las 18 funciones; build de la web y deploy con `swa deploy`; `GET /api/health` → `200` y smoke → **56/56** contra el dominio público; limpieza de usuarios de prueba.
- **Verificación reportada por la herramienta:** el asistente propuso comandos y cambios de configuración, todos ejecutados desde la sesión; los resultados de Health y de la suite son observaciones reales de esas ejecuciones.
- **No verificado:** experiencia real de un comprador abriendo el enlace en un celular, y el documento técnico, manual y video pendientes.

### 17-11-2026 — Actualización desde GitHub, CORS y verificación tras el rebase

- **Solicitud:** hacer `git pull` para incorporar los cambios del compañero sin sobrescribir el trabajo local, mantener CORS y continuar con los entregables del Hito 2.
- **Generado o ajustado:**
  - `git fetch origin` + `git rebase origin/main`: el commit local `94e1b03` pasó a `c019691` sobre `966b8d9` y `29d514a`. Se conservó la versión del compañero en los 15 archivos web/documentación en conflicto y se mantuvieron los cambios de API propios (CORS, `SameSite`, `health`).
  - `vite.config.ts`: proxy `/api` del compañero + `envDir: '../../'`; eliminado `apps/web/src/lib/api.ts` por quedar sin uso.
  - `docs/api.md`, `README.md`, `docs/diagrama-arquitectura.md`, `docs/mapa-producto.md` y `docs/instalacion-portatil.md`: actualizados para reflejar CORS y la verificación en navegador del flujo principal.
- **Verificación ejecutada por la herramienta:** `pnpm -r typecheck` (4/4), `pnpm test` (31/31) y `pnpm --filter api build` sin errores sobre el árbol rebaseado; preflight CORS `204` con cabeceras solo para orígenes permitidos, y `401` con CORS en una ruta protegida. El recorrido completo en navegador se había ejecutado el 13-11 sobre la versión previa al rebase, con borrado de los usuarios ficticios.
- **No verificado:** el recorrido en navegador y el build de producción web sobre la versión final tras el rebase; la API sigue sin desplegarse en Azure.
- **Decisión de conservación:** ante la duplicidad funcional, se priorizó el código del compañero por incluir más características; por eso no se reintrodujeron `AuthContext`, `AuthScreen`, `ProjectContext` ni `projectStorage` propios.

### 13-11-2026 — Refactor por capas de la API

- **Solicitud:** evaluar si convenía empezar por CORS e integración web o por otro pendiente, y ejecutar la alternativa prioritaria antes de la entrega del martes 17.
- **Generado o ajustado:**
  - `apps/api/src/repositories/`: `user.repository.ts`, `project.repository.ts`, `plan.repository.ts` y `selects.ts`; todo el acceso a Prisma queda ahí.
  - `apps/api/src/services/`: `auth.service.ts`, `project.service.ts` y `plan.service.ts`; reglas de credenciales, unicidad y propiedad de recursos.
  - `apps/api/src/functions/{auth,projects,plans}.ts` reducidos a capa de entrada (validación, llamada al servicio, respuesta).
  - Eliminado `apps/api/src/lib/access.ts`; sus proyecciones y búsquedas con filtro de dueño pasaron a los repositorios y servicios.
  - `docs/diagrama-arquitectura.md`: proveedor MySQL definido, tabla de capas con las carpetas reales y estado de la conexión actualizado.
  - `onboarding-nuevo-miembro.md`: estado del Hito 2, de la base de datos y de los tests actualizado a lo implementado.
  - `docs/mapa-producto.md`: aclarado que la API persiste en MySQL pero la web aún usa `localStorage`; PNG marcados como pendientes de exportar.
- **Verificación:**
  - *Ejecutada por la herramienta:* `pnpm --filter api typecheck`, `pnpm --filter api build`, `pnpm test` (20/20) y el guion de integración contra Azure MySQL (33/33), con limpieza de los usuarios de prueba al terminar.
  - *Ejecutada por la herramienta:* comprobación de que `functions/` ya no importa `prisma` y de que el árbol de trabajo solo contiene los cambios del refactor.
  - *Limitaciones:* la API se detuvo después de las pruebas y no está desplegada en Azure; la verificación es local contra la base remota. La suite de integración sigue siendo un guion manual fuera del repositorio.
- **Criterio de priorización usado:** primero los pendientes que son requisito explícito del Hito 2 y hoy incumplidos (capas, documentación que contradice el estado real), después los entregables formales y al final la integración web, que el mapa del producto ubica en el Hito 3.

### 13-11-2026 — Integración de los cambios del compañero y contrato de la API

- **Solicitud:** incorporar los commits que el compañero subió a GitHub (`e5ba813` plantillas inmobiliarias y `99286b4` reorganización de la documentación de base de datos) sin perder el trabajo local de la API, y corregir la documentación que había quedado desactualizada o con enlaces rotos.
- **Generado o ajustado:**
  - Rebase del commit local de la API sobre `origin/main` para mantener historial lineal; resolución del conflicto en `docs/bitacora-decisiones.md` conservando las entradas de ambas partes y arreglo automático en `docs/uso-ia.md`.
  - Nuevo `docs/api.md` con el contrato completo de la API (sesión, errores, validaciones, endpoints y ejemplo).
  - `README.md`: paso de compilación restaurado antes de `pnpm dev:api`, enlace a `docs/api.md` y lista de pendientes actualizada.
  - `docs/instalacion-portatil.md`: build en la sección 7.3 y mención de `iniciar-app.bat api`.
  - Referencias `db/README.md` → `db/README-DB.md` corregidas en la bitácora y en este registro.
- **Verificación:**
  - *Ejecutada por la herramienta:* `pnpm -r typecheck` (4 paquetes), `pnpm test` (20/20 en 2 archivos), `pnpm --filter api build` y `pnpm --filter web build` después del rebase.
  - *Ejecutada por la herramienta:* comprobación de que no quedaban marcadores de conflicto, de que los archivos nuevos del remoto estaban presentes y de que los enlaces apuntaban a archivos existentes.
  - *Limitaciones:* no se repitió el arranque de la API ni la prueba de integración contra Azure en esta sesión; los cambios son de documentación. La afirmación sobre la necesidad del build se deduce de `main: dist/functions/*.js` y del `.gitignore`.
- **Contexto del incidente:** la actualización anterior se había aplicado copiando la carpeta de GitHub encima del proyecto, lo que sobrescribió en disco archivos ya commiteados. Se restauraron desde el commit y se dejó registrada la regla de usar `git fetch` + `merge --ff-only` o rebase.

### 12-11-2026 — API de autenticación y CRUD de proyectos y planos

- **Solicitud:** implementar el backend del Hito 2 sobre la base MySQL ya desplegada: registro e inicio de sesión, sesión persistente, CRUD de proyectos y planos, y aislamiento de datos entre usuarios, verificando todo contra el servidor real.
- **Generado o ajustado:**
  - Dependencias `jose` y `bcryptjs` en `apps/api`.
  - Capa compartida en `apps/api/src/lib`: conexión Prisma única, manejo de errores HTTP, validación de entrada, sesión con JWT en cookie `httpOnly` y consultas restringidas al propietario.
  - Rutas en `apps/api/src/functions`: `auth.ts`, `projects.ts` y `plans.ts` (14 endpoints bajo `/api/v1`, más el health check existente).
  - Ajuste de compilación (`dist/` + `main: dist/functions/*.js`), modo `api` en `iniciar-app.bat`, `SESSION_SECRET` en `local.settings.json.example`, README y `db/README-DB.md`.
  - Entradas correspondientes en `docs/bitacora-decisiones.md`.
- **Verificación:**
  - *Ejecutada por la herramienta en el equipo del estudiante:* instalación de Azure Functions Core Tools de forma portátil en `tools/func`, arranque del host, y guion de integración con **33 comprobaciones exitosas** contra Azure MySQL (autenticación, validación, CRUD, persistencia del JSON del plano, aislamiento entre dos usuarios, borrado en cascada y logout).
  - *Ejecutada por la herramienta:* `pnpm -r typecheck` (4 paquetes sin errores), `pnpm test` (14/14) y `pnpm --filter api build` (emite `dist`).
  - *Ejecutada por la herramienta:* eliminación de los datos de prueba; la base quedó con 0 filas en `user`, `project` y `plan`.
- **Decisiones tomadas por el estudiante:** mecanismo de sesión (JWT en cookie `httpOnly` frente a sesiones en base de datos o `localStorage`) y alcance de la sesión (autenticación + proyectos + planos, no solo autenticación).
- **Limitaciones:** el guion de pruebas no quedó versionado como suite automatizada; no se implementaron límite de intentos de login, recuperación de contraseña ni CORS; la revocación de sesiones no es inmediata; la contraseña y los secretos nunca se compartieron con la IA.

### 12-11-2026 — Despliegue de Azure MySQL y verificación de la migración

- **Solicitud:** crear la base de datos MySQL del Hito 2 en Azure for Students, conectarla desde DataGrip, aplicar la migración versionada de Prisma y comprobar que la persistencia funciona contra el servidor real.
- **Generado o ajustado:**
  - Guía paso a paso para crear el *Flexible Server* (región, nivel Burstable B1ms, almacenamiento, alta disponibilidad, reglas de firewall y `lower_case_table_names`).
  - `apps/api/.env` local (ignorado por git) con `DATABASE_URL` y `sslaccept=strict`, sin credenciales en el repositorio.
  - Comandos de migración (`pnpm db:migrate`, `pnpm db:generate`) y de verificación (`prisma db execute`, consultas a `information_schema`).
  - Diagnóstico de conectividad: pruebas TCP al puerto 3306, comparación de la IP pública y detección de que el proveedor rota direcciones, que explicaba los `Connection timed out` y los errores `P1001`.
  - Entrada correspondiente en `docs/bitacora-decisiones.md`.
- **Verificación:**
  - *Ejecutada por el estudiante:* creación del servidor en el portal, guardado de la contraseña, conexión del data source en DataGrip y ejecución de `CREATE DATABASE floorplan`.
  - *Ejecutada por la herramienta en el equipo del estudiante:* `prisma migrate deploy` aplicó `20261110120000_init_users_projects`; la consulta a `information_schema` confirmó las tablas `user`, `project`, `plan` y `_prisma_migrations`, ambas llaves foráneas y 0 filas; `SELECT 1` con Prisma Client 6.19.3 respondió correctamente; 20/20 conexiones TCP y 3/3 `prisma db execute` exitosas con el firewall definitivo.
- **Limitaciones:** no se crearon datos de prueba ni se ejecutaron operaciones CRUD. La contraseña del administrador nunca se compartió con la IA. El diagnóstico de red se hizo desde la red del estudiante y puede variar en otra red o en la red de la universidad. La estabilidad de la conexión depende de las reglas de firewall acotadas a los rangos del proveedor; es una configuración de desarrollo.

## Sesiones con GitHub Copilot

### 23-11-2026 — Aviso de recuperación de conexión en proxy de desarrollo e interfaz web (GitHub Copilot en VS Code)

* **Solicitud:** detectar de forma fiable cuando el servicio vuelve a estar disponible tras una pérdida de red (en lugar de asumirlo por ausencia de errores), notificando tanto en la consola que abre `iniciar-app.bat` como con un aviso temporal verde en la interfaz web que desaparezca automáticamente a los cinco segundos.
* **Generado o ajustado:** `vite.config.ts` (registro de estado de error en el proxy de Vite y emisión de aviso en consola tras la primera respuesta HTTP posterior), `httpClient.ts` y cliente del visor público (centralización del estado de red y emisión de evento al recibir cualquier respuesta HTTP, incluso con estado de error, tras un fallo), `App.tsx` y `styles.css` (componente de notificación global verde con autocierre a los 5 segundos para toda la aplicación, incluido el visor público), y actualización de `sharedPlanClient.test.ts` (7 casos).
* **Verificación:** *reportada por Copilot:* `pnpm --filter @floorplan/shared build`, `pnpm --filter web typecheck`, prueba focalizada `vitest run src/lib/api/sharedPlanClient.test.ts` (7/7) y `pnpm --filter web build` ejecutados correctamente (con la advertencia conocida de tamaño de chunks).
* **No verificado:** prueba visual manual del banner verde en el navegador desconectando y reconectando el Wi-Fi en tiempo real.

### 19-11-2026 — Visor público de solo lectura (GitHub Copilot en VS Code)

- **Solicitud:** crear la ruta pública `/ver/:token` con un cliente sin cookies, una escena 3D de solo lectura y estados de carga y error, sin modificar `apps/api`, `packages/shared` ni el estado editable.
- **Generado o ajustado:** (commit `cc73050`) `sharedPlanClient.ts` y su prueba, `SharedPlanScreen.tsx`, `sharedPlanScreen.css`, la ruta en `App.tsx`, el script `test: vitest run` y la dependencia `vitest` en `apps/web/package.json`, el script raíz `test` con `pnpm -r --if-present test` y su entrada en `pnpm-lock.yaml`, y el contrato del endpoint en `docs/api.md`.
- **Verificación ejecutada por el estudiante:** sobre el árbol integrado, `pnpm -r typecheck` (4/4), `pnpm test` (41/41: 35 en `packages/shared` y 6 en `apps/web`, incluidos los 6 de `sharedPlanClient.test.ts`) y `pnpm --filter web build` correctos. La suite HTTP del enlace pasó **56/56** contra el SWA desplegado.
- **Verificación posterior:** el visor sí se comprobó contra la API real el 19-11-2026, ya integrado, con un plano válido en navegador headless (véase la sesión «Integración de los cambios del compañero (OpenCode)»).
- **No verificado:** su uso en un celular real.
- **Revisión humana:** la escena no usa el estado editable de `ProjectContext`, no escribe en `localStorage` y el token no se registra en consola ni en mensajes de error; `getSharedPlan` usa `credentials: 'omit'`.

### 19-11-2026 — Control táctil en primera persona (GitHub Copilot en VS Code)

- **Solicitud:** agregar joystick virtual y mirada por arrastre en la primera persona, sin romper teclado ni mouse, con la lógica numérica en `packages/shared` y sus pruebas.
- **Generado o ajustado:** (commit `0b52179`) `TouchControls.tsx`, `touchControls.css`, `FirstPersonView.tsx`, `Scene3D.tsx`, `Editor3DScreen.tsx`, `editorWorkspace.css`, `packages/shared/src/floorplan/navigation.ts` y `navigation.test.ts`.
- **Verificación ejecutada por el estudiante:** sobre el árbol integrado, `pnpm -r typecheck` (4/4), `pnpm test` (41/41, incluidos los 7 casos de `navigation.test.ts`) y `pnpm --filter web build` correctos. El editor conserva el botón *Compartir* junto al control táctil en la misma pantalla 3D.
- **No verificado:** fluidez, rotación horizontal y vertical, y uso simultáneo del joystick y la mirada en un celular real (por ejemplo Redmi 9).

### 19-11-2026 — Actualización del prompt maestro (GitHub Copilot en VS Code)

- **Solicitud:** actualizar `prompt-app-planos-3d.md` con el enfoque inmobiliario, el visor de solo lectura y la nueva regla sobre el esquema Prisma, sin tocar código.
- **Generado o ajustado:** `prompt-app-planos-3d.md` (commit `49c8ff5`). No se creó `.github/copilot-instructions.md`.
- **Verificación:** cambio solo documental; no se ejecutaron pruebas.

### 17-11-2026 — Enlaces públicos de solo lectura (GitHub Copilot en VS Code)

- **Solicitud:** agregar `ShareLink`, endpoints de creación/estado/revocación y lectura pública, migración sincronizada con `db/init.sql`, ampliación de la suite de integración y documentación.
- **Generado o ajustado:**
  - Contrato en `docs/api.md`, modelo `ShareLink` en `schema.prisma`, migración `20261117120000_add_share_links` y `db/init.sql`.
  - `apps/api/src/functions/shares.ts`, `services/share.service.ts`, `repositories/share.repository.ts`, proyecciones en `selects.ts`, validadores `requiredShareToken` y `optionalFutureDate`, y `readOptionalJsonObject` en `http.ts`.
  - `scripts/api-smoke.ps1` con 56 comprobaciones y `apps/api/scripts/cleanup-test-users.mjs`.
  - Entradas nuevas en `docs/bitacora-decisiones.md` y actualización de `README.md` y `db/README-DB.md`.
- **Verificación ejecutada por el estudiante:** `prisma validate`, `prisma generate`, `prisma migrate deploy` y `migrate status` contra Azure MySQL; `pnpm --filter api typecheck` y `pnpm --filter api build`; arranque de `func start` con las cuatro funciones nuevas; ejecución de `scripts/api-smoke.ps1` con `TOTAL=56 FALLOS=0`; limpieza de los usuarios `@fsuni.test`.
- **Verificación reportada por la herramienta:** el asistente propuso el diseño y los fragmentos de código; todos los comandos anteriores se ejecutaron localmente y sus resultados se transcriben arriba.
- **No verificado:** consumo desde la web, despliegue en Azure y comportamiento del enlace desde un celular real. El token se entrega en claro solo en la respuesta de creación; no se guarda en ningún archivo del repositorio.

### 14-11-2026 — Persistencia remota de proyectos y planos (GitHub Copilot en VS Code)

- **Solicitud:** hacer que la web usara la API como repositorio normal de proyectos y planos, conservar `localStorage` como migración, mantener la edición y el historial existentes, respetar el límite de 500 líneas y no modificar `apps/api`, `packages/shared` ni Prisma.
- **Generado o ajustado:** se añadieron la interfaz y los repositorios API/local; se conectaron `ProjectContext`, Inicio, Empezar y los indicadores de guardado de los editores. Se implementaron autosave con debounce y cola serial, alta/renombrado/duplicación/borrado y migración local confirmada. Se actualizaron README, prompt maestro y documentación de decisión, instalación, producto y arquitectura.
- **Verificación ejecutada por la herramienta:** `pnpm test` pasó con 31 pruebas; `pnpm typecheck` pasó para `apps/api`, `apps/mobile`, `packages/shared` y `apps/web`; `pnpm --filter web build` pasó. El build mantuvo la advertencia de chunks mayores a 500 kB. Se comprobó que los archivos de código modificados quedaron por debajo de 500 líneas y que `git diff --check` pasó.
- **No verificado:** el CRUD, autosave e importación no se probaron contra una API activa ni con una sesión real; tampoco se realizó un recorrido manual en navegador. El estado descrito correspondió a implementación y compilación, no a validación de extremo a extremo.
- **Contrato y límites confirmados en el código de la API:** el API devolvió errores `{ error: string }` con códigos HTTP; no expuso códigos de error de aplicación ni una regla de nombres únicos. El recurso Proyecto no modeló un nivel independiente y el cuerpo JSON se limitó a 1 000 000 de caracteres. No se cambió API ni esquema.

### 13-11-2026 — Autenticación web y modo de prueba local

- **Responsable:** Ilian.
- **Solicitud:** conectar la web a la autenticación existente, incorporar formularios y rutas protegidas, y permitir probar la interfaz si la API/base de datos no están disponibles, sin modificar `apps/api` ni Prisma.
- **Generado o ajustado:**
  - Cliente HTTP tipado con cookies incluidas, timeout, comprobación runtime de respuestas y errores de usuario; servicios de autenticación para `/api/v1/auth/me`, `login`, `register` y `logout`.
  - `AuthContext`, estados de carga/error, rutas protegidas, pantallas de login y registro con validación accesible, y estados reutilizables de carga, vacío y error.
  - Validación compartida sin React para correo, contraseña y nombre, basada en las reglas existentes de `apps/api`, con tests Vitest.
  - Proxy Vite `/api` hacia `localhost:7071` y configuración `VITE_API_BASE_URL`.
  - Modo simulado local, habilitado con `VITE_AUTH_MODE=test` solo cuando `import.meta.env.DEV` es verdadero. Simula identidad, registro, login y logout en memoria; no realiza peticiones de autenticación ni persiste sesión. La pantalla indica que la sesión no es real. README y `.env.example` documentan el uso y mantienen el modo desactivado por defecto.
- **Verificación ejecutada por la herramienta:** `pnpm test` (31/31); `pnpm typecheck`; `pnpm --filter web typecheck`; `pnpm --filter web build` (completado con advertencia de chunks mayores a 500 kB); `git diff --check`. En el navegador se comprobó la pantalla de login con el aviso del modo local y el ingreso simulado al gestor.
- **Verificación no disponible:** la API local en `localhost:7071` no respondió; no se validó el flujo de autenticación ni la cookie contra el backend en ejecución.
- **Limitaciones:** el contrato backend usa `{ error: string }` y no incluye código de error ni mapa de validación por campo; el cliente conserva/mapea campos a partir de los mensajes disponibles. La API no configura CORS: el proxy cubre desarrollo same-origin; despliegue cross-origin queda pendiente. La persistencia del plano y proyectos sigue en `localStorage`; no se modificaron `apps/api`, entidades persistidas de `packages/shared` ni Prisma.

### 13-11-2026 — Modo Presentación y navegación en primera persona

- **Responsable:** Ilian.
- **Solicitud:** incorporar una vista limpia 3D reversible y mejorar el recorrido en primera persona con un spawn dentro del plano, altura fija, controles por teclado y colisión contra muros, sin modificar el modelo persistente ni Prisma.
- **Generado o ajustado:**
  - Modo Presentación local en el editor 3D: oculta paneles y controles de edición, conserva cámara y etiquetas, restaura la apertura anterior de los paneles y permite salir con botón o Escape salvo mientras el navegador mantiene el puntero bloqueado.
  - `packages/shared/src/floorplan/navigation.ts`: `findSpawnPoint` elige la habitación de mayor área y busca un punto interior con holgura frente a límites, muros y muebles; `resolveMovement` trata al jugador como un círculo de 0,25 m, impide atravesar segmentos y permite deslizarse y cruzar vanos.
  - `apps/web/src/routes/editor-3d/FirstPersonView.tsx`, `sceneConstants.ts` y `Scene3D.tsx`: cámara a 1,7 m sobre el suelo modelado en `y = 0,025 m`, near de 0,2 m, pitch limitado, flechas con velocidad basada en delta de tiempo, mirada con Pointer Lock y retorno al punto inicial. Se conserva la pose y el objetivo orbital al alternar cámaras.
  - `Editor3DScreen.tsx`, `Walls3D.tsx` y `editorWorkspace.css`: aviso para planos sin habitaciones, leyenda breve, controles de cámara y bloqueo de edición/atajos durante el recorrido.
  - Pruebas de spawn para las dos plantillas, Hogar genérico y plano vacío; pruebas de colisión, deslizamiento y vano.
- **Verificación ejecutada por la herramienta:** `pnpm test` (27/27); `pnpm --filter web typecheck`; `pnpm --filter @floorplan/shared typecheck`; `pnpm --filter web build` (completado con advertencia de chunks mayores a 500 kB); `git diff --check`; archivos revisados bajo 500 líneas.
- **Verificación fallida:** `pnpm typecheck` global se ejecutó, pero falló en `apps/api` por errores de tipos/exportaciones de `@prisma/client`, módulos `bcryptjs` y `jose` no encontrados y un valor `unknown` en `auth.service.ts`. Los typechecks específicos de web y shared sí pasaron.
- **Verificación en navegador:** comprobados el aviso sin habitaciones, el comportamiento de flechas sin scroll y los flujos de entrada/salida y paneles del modo presentación. El navegador integrado rechazó Pointer Lock (`Unable to use Pointer Lock API`), por lo que la captura real del cursor y la mirada por mouse quedan pendientes de comprobar en un navegador compatible.
- **Limitaciones:** no se modificaron `packages/shared` en cuanto a entidades persistidas ni el esquema Prisma; la colisión implementada considera muros, no muebles. La escena usada para probar el navegador estaba vacía.

### 12-11-2026 — Plantillas inmobiliarias (Estudio y 2D+2B) y duplicación por niveles

- **Solicitud:** incorporar tipologías residenciales predefinidas (*Depto Estudio* y *Depto 2D + 2B*) junto al *Hogar genérico* en la pantalla de inicio, y habilitar la duplicación de proyectos como *Piso 2* dentro del gestor multi-proyecto existente sin modificar el esquema de datos ni Prisma.
- **Generado o ajustado:**
  - `packages/shared/src/floorplan/templates/studioApartment.ts` y `twoBedroomApartment.ts`: nuevas plantillas con contornos cerrados, muros compartidos únicos, muebles centrados y vanos representados mediante segmentos de muro ausentes.
  - `packages/shared/src/templates.test.ts`: pruebas unitarias de geometría y clasificación de recintos para las nuevas plantillas.
  - `apps/web/src/context/ProjectContext.tsx` y `apps/web/src/routes/StartScreen.tsx`: unificación de carga mediante `loadTemplate(id)` para las cuatro opciones de inicio.
  - `apps/web/src/lib/projectStorage.ts`, `apps/web/src/lib/projectNames.ts` y `apps/web/src/routes/HomeScreen.tsx`: acción «Duplicar como Piso 2» con asignación de nuevo ID, `level: 2` y normalización de nombres entre Piso 1 y Piso 2.
- **Verificación:**
  - *Reportada por la herramienta:* `pnpm test` pasó (20 pruebas en total), `pnpm typecheck` pasó sin errores y `pnpm --filter web build` completó la compilación (con la advertencia previa de bundles mayores a 500 kB).
  - *Limitaciones:* no se realizó prueba manual de interacción en el navegador ni verificación extremo a extremo del guardado de duplicados en `localStorage`; queda pendiente de ejecución por el estudiante.

### 12-11-2026 — Correcciones puntuales de UI en paneles laterales y detalle de mueble

- **Solicitud:** corregir el solapamiento del botón colapsador sobre el encabezado `RESUMEN` en el editor 2D, separar visualmente las herramientas de modo (`Q`/`W`) de la acción instantánea de bloqueo (`E`), y delimitar el botón global de reconocimiento fotográfico respecto a la foto de referencia individual en el inspector de muebles.
- **Generado o ajustado:**
  - `apps/web/src/routes/editor-2d/Editor2DScreen.tsx` y `apps/web/src/components/editorWorkspace.css`: alineación en fila compartida para `RESUMEN` y su botón colapsador, separación entre grupos `Herramienta` y `Acción`, y reflejo de estado bloqueado/deshabilitado incluyendo muebles seleccionados.
  - `apps/web/src/routes/editor-3d/FurnitureDetailPanel.tsx` y `apps/web/src/styles.css`: incorporación de divisor y subtítulo aclaratorio para separar el escaneo IA del recinto de la foto individual del mueble.
- **Verificación:**
  - *Reportada por la herramienta:* diagnóstico estático del editor (Pylance) sin errores en los cuatro archivos modificados y verificación de tamaño bajo 500 líneas por archivo.
  - *Limitaciones:* `pnpm typecheck` y `pnpm --filter web build` no pudieron ejecutarse durante esta sesión por ausencia de `pnpm`/`corepack` en el `PATH` de ese entorno, ni se realizó prueba visual en navegador; queda pendiente de verificación por el estudiante.

### 10-11-2026 — Rediseño de UI/UX, accesibilidad y layout en editores web

- **Solicitud:** rediseñar la interfaz de usuario en `apps/web` solucionando problemas de diseño, accesibilidad (compatibilidad para daltonismo) y disposición del lienzo. Implementar paneles colapsables, cotas dinámicas en 2D, tramado de suelos, iconografía visual de capas y unificar atajos e instrucciones, eliminando la pantalla de tutorial vacía.
- **Generado o ajustado:**
  - `apps/web/src/components/EditorLayout.tsx`: estructura con laterales colapsables y barra inferior unificada.
  - `apps/web/src/components/EditorHeader.tsx`: mejora de visibilidad de herramientas Undo/Redo y responsividad.
  - `apps/web/src/components/LayersPanel.tsx`: reemplazo de puntos de color por iconos vectoriales y mejoras visuales.
  - `apps/web/src/components/OnboardingModal.tsx`: modal interactivo integrado que reemplaza la pantalla `/tutorial`.
  - `apps/web/src/routes/Editor2DScreen.tsx` y `Canvas2D.tsx`: cotas dinámicas en metros sobre muros, patrón de trama en suelos y resaltado de bloqueos y selecciones.
  - `apps/web/src/routes/Editor3DScreen.tsx` y `TutorialScreen.tsx`: sincronización de atajos `Q`/`W`/`E` y redirección automática desde `/tutorial`.
  - `apps/web/src/components/editor-ui.css`: estilos dedicados para componentes de interfaz del editor.
- **Verificación:**
  - *Ejecutada por el estudiante:* `pnpm typecheck` (sin errores en los 4 paquetes).
  - *Ejecutada por el estudiante:* `pnpm --filter web build` (exitoso, manteniendo la advertencia previa de chunks grandes).
  - *Ejecutada por el estudiante:* verificación visual y de interacción en `http://127.0.0.1:5173/`: colapso de paneles laterales, responsividad de la barra superior, despliegue del modal desde `/tutorial`, dibujado de cotas sobre muros en 2D y respuesta de accesibilidad sin errores en consola.

### 10-11-2026 — Esquema inicial de usuarios, proyectos y planes en MySQL

- **Solicitud:** preparar la base de datos MySQL del Hito 2 con usuarios, proyectos por usuario y planes, dejando el DDL listo para ejecutar desde DataGrip.
- **Generado o ajustado:** `apps/api/prisma/schema.prisma` (`User`, `Project`, `Plan`), migración inicial y `migration_lock.toml`, `db/init.sql`, scripts `db:*`, `db/README-DB.md`, README, onboarding, diagrama de arquitectura, mapa del producto, prompt maestro, bitácora y este registro.
- **Verificación:** `prisma validate` y `prisma migrate diff --from-empty --to-schema-datamodel` se ejecutaron con Prisma 6.19.3 y generaron el SQL sin errores.
- **Limitaciones:** no se conectó a un servidor MySQL ni se aplicó la migración; no hay CRUD ni pruebas de aislamiento todavía. DataGrip no se usó para crear un servidor.

### 10-11-2026 — Actualización de decisión de base de datos y equipo

- **Solicitud:** actualizar la decisión del Hito 2 para utilizar MySQL con Prisma ORM y DataGrip como cliente, y reflejar a FSUni como integrante del equipo junto a Narulian.
- **Generado o ajustado:** configuración del proveedor en el esquema Prisma y ejemplos de `DATABASE_URL`; README, prompt maestro, documentación de base de datos, diagrama de arquitectura, bitácora y este registro.
- **Verificación:** la generación del cliente Prisma con `pnpm db:generate` pasó usando Prisma 6.19.3.
- **Limitaciones:** no se conectó a un servidor MySQL ni se ejecutaron migraciones, operaciones de persistencia o pruebas CRUD. FSUni aporta experiencia previa con MySQL y se enfocará en la capa de datos. El proveedor/servidor MySQL sigue pendiente de decisión. DataGrip no aloja la base de datos.

### 10-11-2026 — Actualización de documentación base para el Hito 2 (README y Prompt Maestro)

- **Solicitud:** actualizar los archivos `README.md` y `prompt-app-planos-3d.md`, que tenían más de un mes de antigüedad y no reflejaban el estado actual del proyecto. Se instruyó a la IA para que usara exclusivamente `docs/bitacora-decisiones.md` y `docs/usoia.md` como única fuente de verdad, con el objetivo de preparar el repositorio para la evaluación del Hito 2 (Backend) y reflejar que el desarrollo es realizado por un único integrante (Narulian).
- **Generado o ajustado:**
  - `README.md`: reescritura completa para cumplir con el Anexo B del reglamento. Incluye la promesa de valor actual, el estado del proyecto (Hito 2), el stack tecnológico real, la estructura de directorios actualizada y los pasos de instalación para una «máquina limpia».
  - `prompt-app-planos-3d.md`: síntesis de las reglas de dominio extraídas de la bitácora (manejo de coordenadas en metros, capas de Konva, `ProjectContext` como fuente de verdad, historial unificado) y directrices estrictas para futuras sesiones de generación de código (p. ej., «no borrar funcionalidades», «ejecutar typecheck»).
- **Verificación:**
  - *Ejecutada por el estudiante:* revisión manual línea por línea y validación cruzada contra `bitacora-decisiones.md` para asegurar que no se incluyeron alucinaciones ni tecnologías descartadas. Se verificó que el nuevo README cumple todos los puntos obligatorios del Anexo B.
- **Limitaciones:** al ser archivos de documentación (Markdown), no se requirió ejecutar `pnpm build` ni `typecheck` para este cambio. Se validó que los comandos de instalación descritos en el nuevo README coinciden con los que actualmente funcionan en el proyecto.

### 09-11-2026 — Soporte multi-proyecto

- **Solicitud:** soporte para varios proyectos guardados (lista, abrir, eliminar, renombrar), migración del formato anterior de un solo proyecto e integración visual en Home.
- **Generado o ajustado:** realizado con GitHub Copilot (VS Code) y edición manual. Reescritura de `projectStorage.ts` y de `ProjectContext.tsx` (multi-proyecto), `HomeScreen.tsx` con lista de proyectos, y botones «Renombrar» y «Nuevo» en ambos editores.
- **Verificación:** no se pudo compilar ni probar en navegador en esta máquina (sin Node en el PATH). La lógica se revisó por inspección.

### 09-11-2026 — Autosave local del proyecto

- **Solicitud:** persistir automáticamente el plano en `localStorage` con debounce, restaurarlo al cargar la app, exponer `lastSavedAt`, `isSaving` y `clearAutosave` en el contexto, y actualizar el indicador del sidebar.
- **Generado o ajustado:** realizado con GitHub Copilot (VS Code) y edición manual. Módulo `apps/web/src/lib/projectStorage.ts` y cambios en `ProjectContext.tsx`, `Editor2DScreen.tsx` y `Editor3DScreen.tsx`.
- **Verificación:** no se pudo compilar ni probar en navegador en esta máquina (sin Node en el PATH). La lógica se revisó por inspección: carga inicial envuelta en try/catch, debounce de 900 ms, limpieza del timer en el cleanup y manejo de errores de `localStorage` (cuota llena o modo privado) sin romper la app.
- **Pendiente de verificación:** prueba end-to-end en una máquina con Node (guardar, recargar la pestaña, confirmar la restauración y el indicador «Autoguardado»).

### 09-11-2026 — Reconocimiento por foto por habitación, selección flexible de color e historial unificado (Fase 2)

- **Solicitud:**
  1. Integrar el reconocimiento por foto desde el panel de detalle de cada habitación (`RoomDetailPanel`), delimitando la creación de muebles al contorno interior sin solapamientos.
  2. Flexibilizar la selección de color sobre foto (mínimo 1 y máximo 3 puntos por objetivo) con auto-avance de pared a piso al llegar al límite, y permitir la aplicación de color aunque la foto no detecte muebles.
  3. Implementar edición manual y estandarización de colores independiente para paredes y suelos, excluyendo explícitamente a los muebles de dicha estandarización.
  4. Permitir el bloqueo/desbloqueo (tecla `E`) de color para paredes y suelos sin desplegar mallas o sprites de candado en la vista 3D.
  5. Unificar el historial de deshacer/rehacer en el contexto compartido para que opere tanto en 2D como en 3D y capture cambios de color, estandarización y estados de bloqueo.
  6. **Restricción explícita:** no ejecutar pruebas unitarias ni de integración durante la sesión.
- **Generado o ajustado:**
  - `RoomDetailPanel.tsx` y `FurnitureFromPhotoModal.tsx`: integración del flujo de escaneo acotado a la habitación seleccionada y validación de espacio disponible dentro del contorno.
  - `usePhotoFurnitureDetection` y modal de foto: lógica de selección con contadores 1/3 a 3/3, auto-avance de objetivo y cálculo promedio de color.
  - `ProjectContext.tsx` y `useFloorPlanHistory.ts`: refactorización del historial compartido para capturar acciones discretas (colores, bloqueos de pared/piso/mueble, estandarizaciones) e invalidar la pila de rehacer ante nuevas escrituras.
  - `Editor2DScreen.tsx` y `Editor3DScreen.tsx`: opciones independientes «Estandarizar paredes» y «Estandarizar suelos», y deshacer/rehacer habilitado en 3D.
  - `WallDetailPanel.tsx` y `RoomDetailPanel.tsx`: controles de color manual y soporte de bloqueo.
- **Verificación:**
  - *Reportada por Copilot:* `pnpm --filter web typecheck` y `pnpm --filter web build` ejecutados y pasados con éxito.

### 05-11-2026 — Reordenamiento de flujos, alineación 2D/3D y corrección de errores de React (Fases 1, 1.1 y 1.2)

- **Solicitud:**
  1. Reorganizar el punto de entrada a dos opciones principales: *Canvas en blanco* y *Hogar genérico* (renombrando el plano cargado a «Hogar genérico», con las habitaciones Habitación, Baño, Living y Cocina).
  2. Solucionar bugs en el editor 2D: corregir la teletransportación/salto de muebles al hacer clic (problema en `dragBoundFunc` por mezcla de coordenadas en píxeles y metros), implementar iconos faltantes (refrigerador, estufa) y garantizar que la selección por clic no mueva el objeto.
  3. Resolver errores de consola de React (`NotFoundError: removeChild` y desmontaje síncrono) al alternar entre `/editor-2d` y `/editor-3d`.
- **Generado o ajustado:**
  - `exampleFloorPlan.ts`: renombrado a «Hogar genérico» y ajuste de posiciones y categorías de mobiliario.
  - `Canvas2D.tsx` y `FurnitureIcons.tsx`: corrección de `dragBoundFunc` (conversión píxeles/metros con `dragDistance`), centrado de iconos en `item.size`, iconos faltantes y renderizado en capa propia sobre habitaciones.
  - `RoomLabel3D.tsx` y `Scene3D.tsx`: reemplazo del componente `Html` de Drei por texto 3D procedural, para evitar la inserción de DOM fuera del árbol de React que causaba fallos de desmontaje.
  - `HomeScreen.tsx`, `StartScreen.tsx` y `ProjectContext.tsx`: ajustes en la lógica de confirmación para pedir guardar solo si existen cambios pendientes sin guardar.
- **Verificación:**
  - *Reportada por Copilot:* `pnpm --filter @floorplan/shared test` (10/10), `pnpm -r typecheck` (4 proyectos) y `pnpm --filter web build` ejecutados exitosamente.
  - *Reportada por Copilot, en navegador (Playwright):* 10 transiciones seguidas entre `/editor-2d` y `/editor-3d` sin errores de consola; comprobación visual de los 7 muebles dentro de sus habitaciones en 2D/3D; verificación del arrastre en ambas direcciones.
- **Commit publicado:** `864f2db` (`fix: align furniture between 2D and 3D`) en la rama `main`.

### 16-10-2026 — Refactor de geometría y tests

- **Solicitud:** mover las operaciones puras del editor 2D a `packages/shared`, extraer el historial a un hook y agregar pruebas unitarias sin cambiar el comportamiento.
- **Generado o ajustado:** módulos compartidos de geometría, muros, división y fusión de recintos y snapping; `useFloorPlanHistory`; pruebas con Vitest. `Editor2DScreen.tsx` pasó de 856 a 325 líneas.
- **Verificación:**
  - *Reportada por Copilot:* la sesión no pudo ejecutar pnpm.
  - *Ejecutada por el estudiante el 16-10-2026:*
    - `pnpm --filter @floorplan/shared test` (10 de 10).
    - `pnpm -r typecheck` (4 proyectos).
    - `pnpm --filter web build` (con aviso de tamaño de chunks, no bloqueante).
    - `pnpm audit` (sin vulnerabilidades conocidas).
- **Limitaciones conocidas:** `sameOutline` no reconoce contornos idénticos con orden inverso, por lo que `addRoom` podría duplicarlos.

### 16-10-2026 — Nuevo inicio: Tutorial y Empezar

- **Solicitud:** pantalla de inicio con Tutorial (página provisoria) y Empezar, que ofrece generar desde una imagen o abrir un canvas en blanco. El plano de ejemplo queda como enlace secundario y se pide confirmación antes de reemplazar un plano con contenido.
- **Generado o ajustado:** `HomeScreen`, `StartScreen`, `TutorialScreen`, `initializeBlankCanvas()` en `ProjectContext`, corrección del primer clic con plano vacío y del tipo de evento en `Canvas2D.tsx`, y actualización del mapa del producto, README y bitácora.
- **Verificación:**
  - *Reportada por Copilot, en navegador:* Tutorial, flujo de imagen (con una imagen sintética), canvas en blanco con una habitación de 4 × 3 m (12,00 m²), plano de ejemplo (4 habitaciones, 48,00 m²) y confirmación de reemplazo.
  - *Ejecutada por el estudiante:* los comandos listados en la sesión «Refactor de geometría y tests» y la prueba con foto real.
- **Limitaciones conocidas:** la vista 2D se reencuadra (80 a 110 px/m) al cerrar la primera habitación. Aparece un error de consola de React (desmontar una raíz durante el renderizado) al terminar el flujo de imagen, pendiente de investigar.
- **Nota:** las opciones de Empezar fueron reemplazadas el 05-11-2026 por Canvas en blanco y Hogar genérico.

### 15-10-2026 — Auditoría de solo lectura

- **Solicitud:** informe del estado del repositorio (tamaño de archivos, tests, scripts, seguridad, git y documentación) sin modificar código.
- **Generado:** `auditoria-temporal.md`, no versionado. No incluyó la ejecución de build, tests ni auditoría de dependencias.
- **Hallazgos usados después:** un archivo sobre el límite de ~500 líneas (`Editor2DScreen.tsx`, 856 líneas), ausencia de tests, y este registro sin mención de Claude ni Gemini.

### Octubre 2026 — Lanzador de un clic (`iniciar-app.bat`)

- **Solicitud:** un `iniciar-app.bat` que levante la app con doble clic, tanto en un equipo con Node instalado como en uno de la universidad sin instalaciones, con una guía manual (`docs/instalacion-portatil.md`).
- **Incidencia:** el estudiante ejecutó el script y falló porque `node_modules` estaba desactualizado (`react-router-dom` y `react-konva` sin resolver). Se pidió que el script ejecute siempre `pnpm install` antes de iniciar.
- **Verificación:** verificada y ampliada posteriormente en las sesiones de noviembre de 2026 con modos `api`, `verificar`, `web-remoto` y `web-local`.

### 08-10-2026 — Lote de mejoras del editor

- **Solicitud:** arrastre de muros en 2D, panel de instrucciones, iconos de muebles en 2D, sincronización 2D–3D, etiquetas de habitación en 3D con opción de ocultarlas, clasificación automática de habitaciones, panel de detalle con contador de muebles, geometrías 3D de bañera y cama, y tipos de cama.
- **Generado o ajustado:** `roomClassification.ts`, `InstructionsPanel`, `RoomDetailPanel`, `FurnitureIcons`, `RoomLabel3D`, ampliación de `ProjectContext`, categorías nuevas de mobiliario, geometrías procedurales, y arrastre de muebles y de muros en 2D.
- **Incidencias:**
  1. El primer resumen de Copilot omitía el arrastre de muros y de muebles en 2D; se detectó al contrastarlo con la especificación y se pidió completarlo.
  2. Después de los cambios dejó de funcionar la selección con clic en el 2D; el estudiante lo detectó y se corrigió ajustando la propagación de eventos y `dragDistance` en `Canvas2D.tsx` (consolidado en la sesión del 05-11-2026).
- **Verificación:**
  - *Reportada por Copilot:* no pudo ejecutar Node ni pnpm en gran parte de la sesión (solo diagnósticos del editor, que no sustituyen el build).
  - El estado resultante se verificó con los comandos del 16-10-2026 y se refinó en las sesiones de noviembre.
- **Limitaciones conocidas:** superado y estabilizado por las refactorizaciones de noviembre de 2026.

### 06-10-2026 — Detección de muebles desde foto

- **Solicitud:** crear los muebles del plano a partir de una foto, sin calcular su posición real.
- **Generado o ajustado:** hook `usePhotoFurnitureDetection` (TensorFlow.js y COCO-SSD, cargados bajo demanda y ejecutados en el navegador), modal de revisión y corrección antes de confirmar, marcador de regiones de color, nuevas funciones en `ProjectContext` y una pantalla de inicio con dos caminos.
- **Verificación:**
  - *Reportada por Copilot:* build exitoso.
  - *Ejecutada por el estudiante (16-10-2026):* prueba manual con una foto real; identificó bien los muebles.
- **Limitaciones conocidas:** el modelo reconoce pocas categorías (silla, sofá, cama, mesa, TV); lo demás cae en «otro». Las posiciones iniciales son aproximadas y el usuario las ajusta a mano. El primer uso necesita internet para descargar el modelo.

### 04-10-2026 y 05-10-2026 — Piso de varias habitaciones

- **Solicitud:** ampliar el prototipo de una habitación a un piso de varias habitaciones; editar, dividir y fusionar recintos mediante muros; selección, bloqueo, deshacer y atajos (Q seleccionar, W generar pared, E bloquear, Enter confirmar, Escape cancelar); reposicionar muebles; mantener la integridad al editar elementos bloqueados o muebles superpuestos.
- **Generado o ajustado:** modelo compartido de piso, habitaciones, muros y muebles; datos de ejemplo; operaciones del editor 2D; arrastre de muebles en 3D; reglas de bloqueo y solapamiento; bitácora y mapa del producto.
- **Incidencias:** durante una reproducción en navegador se detectó que contornos con vértices duplicados impedían fusionar recintos, y se corrigió.
- **Verificación:**
  - *Reportada por Copilot:* builds y typechecks en distintas etapas.
  - En cambios posteriores de esas solicitudes el estudiante pidió no ejecutar tests; el typecheck se ejecutó y pasó.
- **Limitaciones conocidas:** no se declara validación visual completa de todas las reglas.

### 01-10-2026 — Referencia normativa OGUC

- **Solicitud:** validación no bloqueante de la altura de los muros contra los mínimos de la Ordenanza General de Urbanismo y Construcciones.
- **Generado o ajustado:** `normativa.ts` con las alturas mínimas de recintos habitables, zonas de paso y puertas; altura inicial de muro de 2,30 m; campo editable de altura con aviso bajo el mínimo; entrada en la bitácora.
- **Origen de los valores:** los aportó el estudiante desde una fuente externa (modulor.cl/oguc). Ni Copilot ni Claude los contrastaron con el texto oficial de la OGUC; la app los presenta como referencia, no como validación legal.
- **Verificación:**
  - *Reportada por Copilot:* comprobación en el navegador (sin aviso a 2,30 m; aviso a 2,10 m) y diagnósticos de TypeScript sin errores.
  - *Ejecutada por el estudiante:* `pnpm --filter web build` exitoso.

### 29-09-2026 — Fase 0: estructura del monorepo

- **Solicitud:** preparar el monorepo pnpm para la app web de planos, Azure Functions con Prisma, la app Expo y los tipos compartidos; actualizar la documentación inicial.
- **Generado o ajustado:** configuración del workspace, scaffold de Expo y `packages/shared`; reubicación del scaffold web y API existente; README, `.gitignore`, `.env.example`, bitácora y este registro.
- **Verificación:**
  - *Reportada por Copilot:* el typecheck recursivo completó en `api`, `mobile`, `shared` y `web`; el build no quedó confirmado porque la política de ejecución de PowerShell bloqueó `pnpm.ps1`.
  - *Ejecutada por el estudiante:* corrigió esa política y corrió `pnpm run build` en su equipo, que completó sin errores (con un aviso no bloqueante de tamaño de bundle).
- **Commit publicado:** primer commit `e67697e`.

### 29-09-2026 — Hito 1: prototipo navegable

- **Solicitud:** convertir la demo web inicial en un prototipo navegable con onboarding, editores 2D y 3D, datos de ejemplo, documentación actualizada y licencias aclaradas.
- **Generado o ajustado:** rutas con `react-router-dom`; contexto React para compartir los datos de habitación y mobiliario; lienzo 2D con `react-konva`; escena 3D con `react-three-fiber` y `drei`; cotas, medidas y superficie; componentes reutilizables; controles de cámara y panel de detalle del mobiliario.
- **Decisiones técnicas documentadas:** snapping de los segmentos a incrementos de 45° y cierre del polígono por proximidad al primer vértice; un muro como caja por segmento del contorno. Ver la [bitácora de decisiones](./bitacora-decisiones.md).
- **Verificación:**
  - *Reportada por Copilot:* `pnpm --filter web build` pasó, y se comprobaron en el navegador las rutas, el cálculo de área y longitudes, y la selección de muebles. Vite mostró una advertencia no bloqueante por el tamaño del bundle 3D.
- **Commit publicado:** `982f83d`, que incluye a Copilot como coautor.

## Uso de Claude y Gemini (chat)

### Claude (22-11-2026 al 23-11-2026): Manual de uso, documentación final y verificación de fuentes

- **Solicitud:** redactar el manual de uso e instalación tomando como pauta una guía de instalación de software que el docente considera sólida, y redactar la documentación final de los Hitos 2 y 3 (el Hito 2 se integró a esta entrega) a partir del documento del Hito 1, la bitácora de decisiones, el README, `docs/api.md`, `db/README-DB.md` y la ficha técnica del backend de FSUni. También se pidió actualizar ambos textos con los hechos nuevos (Gemini desactivado, región de la Function App, formato del enlace compartido) y decidir qué hacer con los documentos antiguos del repositorio.
- **Generado o ajustado:**
  - Borrador del manual (ocho secciones, tabla de solución de problemas y datos de prueba), con marcadores `[CAPTURA n]` y `[verificar]` para lo que no se podía comprobar sin la interfaz.
  - Borrador de la documentación final (catorce secciones, anexo de documentación técnica y bibliografía en APA): trazabilidad con el Hito 1, lo que salió mal y cómo se resolvió, diseño de la API, modelo de datos, credenciales, datos personales (Ley 21.719), uso de IA, limitaciones y conclusión.
  - Recomendaciones sobre el repositorio: eliminar `onboarding-nuevo-miembro.md` (contradictorio) y archivar la propuesta del Hito 1 en `docs/historico/` en lugar de borrarla.
- **Verificación ejecutada por la herramienta:**
  - Se abrieron las páginas del Repositorio Académico de la Universidad de Chile de las dos tesis citadas en el Hito 1. Se comprobó que las cifras (30 % y 64 %) coinciden con los resúmenes, y que dos citas estaban atribuidas al profesor guía en lugar del autor: se corrigieron a Herbach Mayorga (2019) y Reuck Contreras (2019).
  - La cifra de Urbanimmersive (2.000 pies cuadrados en menos de 5 minutos, antes entre 20 y 30) se contrastó con resultados de búsqueda, incluida una copia del comunicado en otro sitio. La página citada (TourBuzz) no pudo abrirse directamente.
  - La cifra de OPAL AI coincide con su página, pero no se reutilizó. La de Statista había cambiado con las actualizaciones de la página, por lo que tampoco se reutilizó.
  - La altura mínima de 2,30 m (artículo 4.1.1 de la OGUC) se contrastó con resultados de búsqueda del MINVU y de Modulor, sin abrir la página citada.
  - La fecha de publicación de la Ley 21.719 (13-12-2024) y su enlace de la BCN se contrastaron con búsqueda. Se encontró además una noticia sobre un proyecto para postergar su vigencia, cuyo estado no se pudo confirmar.
  - Se detectaron incoherencias en la documentación: fechas de verificación que no coincidían, un diagrama que mostraba un servicio no construido y un documento de incorporación con datos contradictorios.
- **No verificado:**
  - Claude no ejecutó el proyecto, las pruebas ni los despliegues: todos los resultados (70 pruebas, 56 comprobaciones contra Azure, prueba de Gemini del 22-11) provienen de la ficha técnica de FSUni y de la bitácora.
  - No se abrieron una por una las páginas de documentación técnica del Anexo A (React, Vite, Konva, Three.js, React Three Fiber, Azure, MySQL, Prisma, Gemini, OWASP y la especificación de JWT).
  - Los rótulos de la interfaz del manual se tomaron del README y de los prompts, no de la pantalla.
  - Quedan pendientes, marcados entre corchetes, la prueba en celular físico, la instalación en un clon limpio, la validación con usuarios, el motivo de no usar Blob Storage y las condiciones del proveedor de IA.

### Claude — documentos del Hito 1 (29-09-2026)

- **Qué hizo:** redactó `docs/diagrama-arquitectura.md`, `docs/mapa-producto.md` y `docs/propuesta-comercial-hito1.docx` a partir del prompt maestro del proyecto aportado por el estudiante. Para el problema de mercado hizo búsquedas web y parafraseó cifras de OPAL AI (blog), Urbanimmersive (comunicado de prensa), Statista (mercado de decoración en Chile) y dos tesis de la Universidad de Chile.
- **Después:** el mapa del producto lo actualizaron el estudiante y Copilot cuando cambió el alcance (piso completo, detección por foto, nuevo inicio y enfoque inmobiliario).
- **Verificación:** Claude revisó visualmente el `.docx` generado. Las citas de las tesis de la Universidad de Chile (Herbach Mayorga, 2019; Reuck Contreras, 2019), la altura mínima OGUC (2,30 m) y el comunicado de Urbanimmersive fueron contrastados posteriormente en la revisión documental del 22-11-2026 al 23-11-2026; las cifras descartadas de OPAL AI y Statista no se reutilizaron en la documentación final.

### Claude — revisión de seguridad de dependencias (29-09-2026)

- **Qué hizo:** búsquedas web sobre CVE de Vite (CVE-2026-39363, CVE-2026-39364, CVE-2026-39365), Prisma (CVE-2021-21414), riesgos de cadena de suministro y de configuración en Azure Functions; redactó la entrada correspondiente de la bitácora.
- **Verificación (estudiante, 16-10-2026):** `pnpm audit` sin vulnerabilidades conocidas; versión de Vite observada en el build: 6.4.3. Las alertas automáticas de seguridad de GitHub quedaron habilitadas en el repositorio.

### Claude — prompts y revisión de resultados (29-09-2026 al 16-10-2026)

- **Prompts redactados para Copilot:** estructura del prototipo, lanzador y guía portátil, validación OGUC, piso completo, atajos y bloqueo, detección por foto, auditoría de solo lectura, refactor con tests y nuevo inicio.
- **Revisión:**
  - Contrastó los resúmenes de Copilot con lo pedido (por ejemplo, los ítems omitidos del lote del 08-10-2026).
  - Analizó `Editor2DScreen.tsx` y `Canvas2D.tsx` pegados por el estudiante y señaló posibles causas del fallo de clics y errores de diseño en el arrastre de muebles y de muros.
  - Analizó el informe de auditoría y propuso el plan de refactor.
- **Texto de bitácora y de este registro:** redactó borradores que el estudiante adaptó.
- **Límite:** no accedió al repositorio ni ejecutó código del proyecto. Las correcciones las aplicaron Copilot o el estudiante.

### Claude — análisis de alcance (29-09-2026 al 16-10-2026)

- **Qué hizo:** evaluó la reconstrucción 3D desde fotos y recomendó dejarla fuera del semestre. El estudiante decidió implementar solo la detección de muebles desde foto; las decisiones de alcance son del estudiante.

### Gemini

- **Uso declarado:** redacción de prompts técnicos para GitHub Copilot (reordenamiento de flujos del 05-11-2026, colores y bloqueos de pared/suelo), diagnóstico de configuración de entorno portátil en Git Bash (`.bashrc` y resolución de conflictos de índice Git) y redacción de entradas de bitácora y registro de IA.

## Terceros, licencias y datos

- Dependencias principales del Hito 1 (React, React DOM, React Router DOM, Konva, react-konva, Three.js, `@react-three/fiber`, `@react-three/drei`): declaran licencia MIT; el paquete del proyecto declara `UNLICENSED`. Se respetan los avisos de sus dependencias transitivas y de recursos de terceros.
- Detección por foto: `@tensorflow/tfjs` y `@tensorflow-models/coco-ssd` declaran licencia **Apache-2.0**. Según el diseño documentado, el análisis de la imagen ocurre localmente en el navegador y la foto no se envía a un servidor propio; los pesos del modelo se descargan desde el CDN público de TensorFlow en el primer uso.

## Pendientes de verificación antes de la entrega

- [x] Contrastar las cifras de la propuesta comercial con las fuentes originales (realizado el 23-11-2026 en la documentación final).
- [x] Contrastar los valores de altura mínima con el texto oficial de la OGUC (art. 4.1.1 contrastado el 23-11-2026).
- [x] Confirmar la activación de alertas de seguridad en GitHub.
- [x] Verificar la licencia de TensorFlow.js y COCO-SSD (Apache-2.0).
- [ ] Confirmar que `.npmrc` no conserva `minimum-release-age=0` en el repositorio.
- [ ] Ejecutar la prueba en celular físico real siguiendo `docs/prueba-celular.md` (hasta ahora verificado mediante emulador móvil de Microsoft Edge en escritorio).

Este archivo registra las solicitudes y los cambios reflejados en la bitácora y en el historial de trabajo; no sustituye cualquier declaración adicional por sesión que exija la política de integridad académica del curso.