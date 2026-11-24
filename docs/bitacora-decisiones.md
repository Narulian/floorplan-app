# Bitácora de decisiones

> Formato de fechas: **DD-MM-AAAA** (día-mes-año). Las entradas van de la más reciente a la más antigua.

## 23-11-2026 — Detección activa y notificación global de recuperación de conexión

- **Decisión:** centralizar el rastreo del estado de conectividad en el cliente HTTP (`httpClient.ts` y cliente del visor público `/ver/:token`) y en el proxy de desarrollo (`vite.config.ts`), disparando una confirmación explícita solo cuando se recibe una respuesta HTTP válida tras un fallo previo de red.
- **Alternativas evaluadas:** inferir la recuperación por la simple ausencia de nuevos errores en consola, o realizar *polling* periódico al servidor con peticiones de salud. Se descartó el *polling* para no generar tráfico innecesario contra Azure y la ausencia de errores por ser ambigua; cualquier respuesta HTTP recibida (incluidos 401, 404 o 500) confirma que el servidor volvió a responder, aunque la operación no haya tenido éxito.
- **Motivo:** al desconectarse el Wi-Fi durante el desarrollo o uso, `iniciar-app.bat` mostraba errores `ENOTFOUND` del proxy y la web fallaba en múltiples flujos sin avisar claramente al usuario en qué momento el servicio volvía a estar operativo.
- **Resultado:** en consola se imprime `Conexion con el backend restaurada correctamente.` y en la raíz de la interfaz (`App.tsx`) se despliega un banner global verde («Conexión con el servicio restaurada correctamente.») que se oculta automáticamente a los 5 segundos, cubriendo tanto las pantallas autenticadas como el visor público de solo lectura.
- **Verificación:** `pnpm --filter @floorplan/shared build`, `pnpm --filter web typecheck`, prueba focalizada `vitest run src/lib/api/sharedPlanClient.test.ts` (7/7) y `pnpm --filter web build` ejecutados sin errores.

## 22-11-2026 — Repetibilidad y reintento ante 503

- **Verificación ejecutada:** 5 corridas secuenciales por modelo sobre `departamento estudio.jpg`, sin cambios en la app.

  | Modelo | Éxitos | 503 | Tiempos | Objetos por respuesta correcta |
  |---|---:|---:|---|---|
  | `gemini-3.5-flash-lite` | 2/5 | 3/5 | 2,3–7,0 s | 5–7 |
  | `gemini-3.1-flash-lite` | 4/5 | 1/5 | 3,3–4,5 s | 6–8 |
  | `gemini-flash-lite-latest` | 2/5 | 3/5 | 1,3–7,8 s | 6–9 |

- **Prueba de reintento:** con `gemini-3.1-flash-lite` y un reintento único ante `503` (espera de 600 ms), 5/5 respuestas `200`, 3,3–4,7 s y 7–9 objetos. En esa tanda no apareció el 503, pero la capacidad de reintento cubre los picos observados antes.
- **Conclusión:** el modelo estable es `gemini-3.1-flash-lite`, no `3.5` ni el alias `latest`. Se recomienda fijarlo y añadir un reintento en `apps/api` para el deploy del lunes. Gemini sigue apagado para la demo; esto es solo diagnóstico.

## 22-11-2026 — Pruebas de normalización con modelos lite

- **Verificación ejecutada:** llamadas directas al proveedor con el payload de la app, seguidas de `extractPhotoAnalysisText` y `normalizePhotoAnalysis` del paquete compartido, sobre las dos fotos completas. No se tocó la BD ni la configuración desplegada.

  | Modelo | Foto | HTTP | Tiempo | Objetos normalizados |
  |---|---|---:|---:|---|
  | `gemini-3.5-flash-lite` | `departamento estudio.jpg` (1) | 200 | 9,35 s | 9: microondas, refrigerador, puerta, cama, módulo cocina, mueble, encimera, silla, fregadero |
  | `gemini-3.5-flash-lite` | `departamento estudio.jpg` (2) | 200 | 4,64 s | 5: módulo cocina, puerta, cama, mueble, encimera |
  | `gemini-3.5-flash-lite` | `cocina.png` (1) | 200 | 6,58 s | 6: refrigerador, 2 módulos cocina, horno, ventana, fregadero |
  | `gemini-3.5-flash-lite` | `cocina.png` (2) | 200 | 5,73 s | 5: ventana, 2 módulos cocina, horno, refrigerador |
  | `gemini-3.1-flash-lite` | `departamento estudio.jpg` | 200 | 3,95 s | 7: puerta, cama, microondas, mueble, módulo cocina, encimera, silla |
  | `gemini-3.1-flash-lite` | `cocina.png` | 200 | 3,92 s | 6: horno, refrigerador, alacena, ventana, módulo cocina, fregadero |

- **Conclusión:** ambos modelos lite devuelven categorías del catálogo propio (incluidas `modulo-cocina` y `ventana`), con `nivel`, `profundidad` y `pared` válidos, y sin `503` en estas repeticiones. `3.5` entregó más objetos; `3.1` fue más rápido. El primer intento de `3.5` tardó 9,35 s, dentro del objetivo de ~15 s.
- **Estado:** sigue siendo diagnóstico; Gemini permanece desactivado para la demo según la decisión anterior.

## 22-11-2026 — Confirmación: Gemini apagado para la demo

- FSUni confirmó el 22-11-2026 que Gemini queda **desactivado para la demo del martes 24-11-2026**, pero que se continúan haciendo pruebas.
- No se cambia la configuración desplegada hoy, no se reinicia la Function App y no se modifica el build final: `PHOTO_ANALYSIS_ENABLED=false` sigue vigente para el deploy del 23-11. Las pruebas posteriores son solo diagnóstico local contra el proveedor, sin usuarios ni datos nuevos en la BD.

## 22-11-2026 — Diagnóstico de latencia: modelos flash-lite

- **Decisión:** proponer inicialmente `gemini-3.5-flash-lite`, revisada después a `gemini-3.1-flash-lite` por las pruebas de repetibilidad; el interruptor `PHOTO_ANALYSIS_ENABLED=false` queda para el build final. No se cambia hoy el comportamiento de la Function App desplegada ni se reinicia el servicio.
- **Motivo:** las llamadas directas con el payload exacto de la app demostraron que `gemini-3.6-flash` sí produce JSON válido (`STOP`), pero tarda **19,5 s, 30,7 s y 43,5 s** en tres muestras. El fallo observado en la app (`502`/`500` entre 33 s y 70 s) es de latencia, no de parseo. `thinkingBudget: 0` no mejoró (19,5–35,6 s).
- **Verificación ejecutada (llamadas directas, clave leída desde Azure y nunca mostrada):**

  | Modelo | Muestra | HTTP | Tiempo | Objetos |
  |---|---|---:|---:|---:|
  | `gemini-3.6-flash` | baño/recorte, cocina aparte, cocina/recorte | 200 | 19,5 / 30,7 / 43,5 s | parseables |
  | `gemini-flash-lite-latest` | cocina aparte | 200 | 3,5 s | 7 |
  | `gemini-3.5-flash-lite` | cocina aparte | 200 | 4,8 s | 7 |
  | `gemini-3.1-flash-lite` | cocina aparte | 200 | 6,4 s | 8 |
  | `gemini-3.5-flash-lite` | `departamento estudio.jpg` completa | 200 | 6,2 s | 9 |
  | `gemini-3.5-flash-lite` | `cocina.png` completa | 200 | 6,2 s | 6 |
  | `gemini-flash-lite-latest` | `departamento estudio.jpg` completa | 200 | 5,7 s | 6 |
  | `gemini-flash-lite-latest` | `cocina.png` completa | 503 | 5,7 s | 0 (demanda) |

  Los recortes diminutos de living y baño devuelven 0 objetos con cualquier modelo; con las fotos completas el modelo lite devuelve 6–9 objetos. El alias `latest` y `3.5` tuvieron más `503` por demanda; la versión fija `gemini-3.1-flash-lite` resultó más estable en 5 repeticiones.
- **Aplicación:** `apps/api/local.settings.json.example` usa `gemini-3.1-flash-lite` tras la revisión. Se propone para el deploy del 23-11: bajar el timeout de Gemini de 60 s a 15 s y reintentar una vez ante `503`; el timeout de la web (70 s) lo ajusta FSUni en `apps/web`. No se tocó `apps/web`.
- **No verificado:** el modelo lite aún no se probó de extremo a extremo en la Function App desplegada; hacerlo requiere aplicar el setting y reiniciar, o esperar al deploy del lunes. Las medidas son del proveedor, con el mismo payload que construye la app.

## 22-11-2026 — Decisión Gemini: no conservar la beta

- **Decisión:** no conservar Gemini como beta. Se mantiene el código, pero se desactiva mediante la variable `PHOTO_ANALYSIS_ENABLED=false`; la web sigue usando COCO-SSD con su aviso integrado, sin error bloqueante para el usuario.
- **Motivo:** con sesión iniciada y 5 muestras reales obtenidas de las 2 fotos que aportó FSUni, solo 2 dieron resultados aprovechables; hubo respuestas `502`, tiempos de 33-35 s y un `500` adicional en la interfaz tras ~70 s. No se cumplen los tres criterios acordados (≥4/5 utilizables, sin 5xx, <~15 s).
- **Material usado:** `C:\Users\ferna\OneDrive\Escritorio\imagenes_de_prueba\departamento estudio.jpg` y `cocina.png`. De la foto de estudio se tomaron 4 recortes (cocina, living, dormitorio y un fragmento de 48×207 px de baño) y se añadió la cocina aparte. **No son 5 fotos independientes y no existe foto real de baño**; FSUni lo advirtió y se deja constancia.
- **Aplicación:** `apps/api/src/services/photo-analysis.service.ts` comprueba `PHOTO_ANALYSIS_ENABLED` antes de usar la clave; `apps/api/local.settings.json.example` incluye la variable en `false`. No se tocó `apps/web` (propiedad de FSUni): el fallback existente ya absorbe el `503` y muestra el aviso de detector integrado.
- **Verificación ejecutada:** con `iniciar-app.bat web-remoto` y sesión activa, llamadas directas autenticadas a `POST /api/v1/photo-analysis`:

  | # | Muestra | Bytes | HTTP | Tiempo | Resultado |
  |---|---|---:|---|---:|---|
  | 1 | Cocina (recorte estudio) | 42.495 | 200 | 12,23 s | 6 objetos: cama, puerta principal, armario empotrado, puerta de baño, mesita de noche, encimera; categorías y `nivel`/`profundidad`/`pared` válidos. Etiquetas incongruentes para una cocina. |
  | 2 | Living (recorte estudio) | 11.264 | 200 | 6,16 s | 0 objetos; sin datos útiles. |
  | 3 | Dormitorio (recorte estudio) | 70.590 | 200 | 10,59 s | 6 objetos: cama, armario, puerta, encimera, mesita de noche, taburete; categorías y posiciones válidas. |
  | 4 | Baño (recorte 48×207, no foto real) | 2.121 | 502 | 32,96 s | `El proveedor de IA devolvió un JSON inválido`. |
  | 5 | Cocina aparte | 87.119 | 502 | 34,57 s | `El proveedor de IA devolvió un JSON inválido`. |

  Observación adicional: el primer intento desde la interfaz con la muestra 1 terminó en **`500` sin cuerpo JSON tras 70,06 s** y cayó a COCO sin detecciones; un reintento directo devolvió el `200` de la tabla. La respuesta `200` con imagen mínima fue de 4,18 s, por lo que el backend y la sesión funcionaban.
- **No verificado:** el efecto de `PHOTO_ANALYSIS_ENABLED=false` en la Function App desplegada hasta que se publique el código que lee la variable y se reinicie la app. La prueba en el navegador sí confirmó que un error de la API no bloquea el flujo: muestra el aviso «El análisis avanzado no está disponible ahora» y permite aplicar colores/muebles de COCO.

## 22-11-2026 — Intento de revisión de crédito y gasto en Azure

- **Decisión:** intentar la revisión de consumo con Azure CLI en modo solo lectura, sin imprimir identificadores de suscripción ni secretos.
- **Verificación ejecutada:** `az account show` devolvió la suscripción activa con estado `Enabled`. `az consumption usage list --start-date 2026-11-15 --end-date 2026-11-22` devolvió **86 filas** de consumo (Storage, Functions y App Service), pero los campos `pretaxCost`, `usageQuantity` y `usageStart` llegaron como `None`, por lo que **no se pudo calcular el gasto diario**. El saldo de crédito de Azure for Students tampoco se expone mediante ese comando.
- **No verificado:** gasto diario real y crédito disponible. FSUni debe comprobarlo en el portal de Azure antes del cierre. No se ejecutó ningún cambio ni se imprimió ningún secreto.

## 22-11-2026 — Respuestas de FSUni sobre el cierre

- FSUni indicó que iba a pegar las rutas de las fotos; posteriormente aportó la carpeta con 2 fotos y confirmó la sesión iniciada. La decisión de Gemini quedó ejecutada y documentada en la entrada «Decisión Gemini: no conservar la beta» de esta misma fecha.
- Cuenta demo para el martes 24: **aún no decidida**. No crear ninguna otra cuenta hasta que FSUni indique el correo; las cuentas `@fsuni.test` siguen pendientes de borrar desde una IP autorizada.
- Documento técnico del Hito 2: FSUni reportó que **no ha sido entregado** y sigue pendiente.
- Rotación de secretos: FSUni reportó que **`GEMINI_API_KEY` ya fue rotada**. Queda sin confirmar el estado de `SESSION_SECRET`, `DATABASE_URL` y `AzureWebJobsStorage`. No se registraron valores nuevos.
- No se ejecutaron pruebas, builds ni deploys con estas respuestas; son datos reportados por FSUni, no verificaciones propias.

## 22-11-2026 — Cierre backend del Hito 3: secretos, ficha y colección

- **Decisión:** respetar el reparto de archivos acordado con FSUni (yo solo `apps/api`, `db/`, `docs/api.md` y esta bitácora; FSUni lleva `README.md`, `docs/` y `apps/web`). Se autorizó expresamente crear `docs/ficha-backend.md` dentro de `docs/`. La colección de peticiones se guarda en `apps/api/tests/`.
- **Motivo:** dejar constancia real antes del congelamiento de las 18:00 y no afirmar verificaciones que no se ejecutaron. La decisión de Gemini sigue bloqueada hasta recibir 5 fotos reales y sesión iniciada.
- **Aplicación:** se creó `docs/ficha-backend.md` con datos personales, medidas, arquitectura en capas, flujo del enlace compartido, borrado en cascada sin endpoint nuevo y flujo de foto; se creó `apps/api/tests/floorplan-api.postman_collection.json` con variables vacías para credenciales; se corrigieron `docs/api.md` y `db/README-DB.md` para reflejar que el payload corregido ya está publicado y que la limpieza de usuarios `@fsuni.test` sigue pendiente.
- **Verificación ejecutada:** `git fetch` + `git pull --rebase` sin cambios, `HEAD` = `origin/main` = `9f9d3d6`, autores de los últimos 3 commits correctos. Escaneo del árbol y el historial: `.env.example` y `local.settings.json.example` solo tienen valores ficticios; no aparecieron patrones de claves reales. La colección importa como JSON válido (4 carpetas). No se ejecutaron builds, migraciones, smoke ni deploys en esta tarea.
- **No verificado:** prueba Gemini con 5 fotos y sesión, limpieza de usuarios de prueba, rotación de secretos expuestos accidentalmente en una comprobación anterior, crédito/gasto de Azure y smoke posterior al último deploy. La rotación la ejecuta FSUni en Azure y no se registran valores nuevos.

## 22-11-2026 — Publicación conjunta de API y web

- **Decisión:** publicar de una vez `4978127`, `3dd8d82`, `6c66555` y `7afe9fe` tras la aprobación explícita del usuario, sin tocar el código. La API se publicó con build remoto y la web con `swa deploy --env production`, sin `--api-location`.
- **Motivo:** la prueba del usuario no reconocía la ventana porque seguía consultando el backend desplegado antiguo: Gemini caía al respaldo COCO-SSD, que no conoce ventanas, y la web pública tampoco tenía las categorías nuevas. Publicar solo una de las dos capas no habría resuelto el flujo.
- **Aplicación:** carpeta temporal de la API sin secretos ni dependencias de workspace, con `@floorplan/shared` precompilado como dependencia `file:`; primer intento fallido por BOM UTF-8 en el `package.json`, corregido antes de repetir. El `.env` generado por el CLI de SWA se eliminó. Sin cambios en el repositorio.
- **Verificación ejecutada:** API `exit=0`, 21 funciones, `/api/health` → `200`, `/api/v1/photo-analysis` sin sesión → `401`; web `exit=0` y coincidencia del bundle remoto con el local. No se pasó el smoke completo para evitar nuevos usuarios de prueba.
- **No verificado:** prueba con la foto real tras el deploy; hace falta que el usuario inicie sesión en la pestaña del navegador.

## 21-11-2026 — Fase 1: detección de ventanas y puertas

- **Decisión:** no entrenar Gemini ni añadir un agente LLM externo. Gemini sigue siendo el modelo de visión; el código propio valida, ancla a la pared y presenta la revisión al usuario. Se añaden `ventana` y `puerta` con un campo `pared` y se dejan los huecos reales para una Fase 2.
- **Motivo:** con unas pocas fotos un fine-tuning multimodal no sería fiable y el obstáculo principal no es el nombre, sino saber en qué muro está la abertura y a qué altura. Esa decisión se puede corregir en el modal sin reentrenar.
- **Aplicación:** `photoFurniture.ts` y `photoAnalysis.ts` amplían catálogo, prompt, esquema y normalización; `usePhotoFurnitureDetection.ts` y `photoPlacement.ts` infieren y aplican la pared con rotación; `FurnitureFromPhotoModal.tsx` ofrece el selector; `Furniture.tsx` aplica la rotación; `ProceduralFurniture.tsx` dibuja los nuevos modelos. Sin deploy.
- **Verificación ejecutada:** build del paquete compartido, `pnpm test` → 70/70, `pnpm -r typecheck` → 4/4 y build web correcto; se actualizó `docs/api.md`.
- **No verificado:** respuesta real de Gemini con aberturas y revisión visual del usuario; API y web siguen pendientes de publicar.

## 21-11-2026 — Categoría y modelo del módulo de cocina

- **Decisión:** representar el mueble de cocina con puertas altas y hueco para el microondas como una categoría propia (`modulo-cocina`), no como `alacena`, y dibujarlo con base, hueco abierto y dos puertas superiores. La base comparte la altura de encimera (0,92 m) con el `fregadero` para que la transición sea continua.
- **Motivo:** el usuario aclaró que el objeto visto en la foto no es una despensa: arriba tiene dos puertas, en medio la apertura del microondas y abajo otro mueble que conecta con el fregadero. El modelo genérico de alacena no mostraba esa estructura y el prompt no permitía pedirla.
- **Aplicación:** `packages/shared/src/photoFurniture.ts` añade la categoría, etiqueta, tamaño y mapeo por texto; `packages/shared/src/photoAnalysis.ts` la pide explícitamente en el prompt; `apps/web/src/routes/editor-3d/ProceduralFurniture.tsx` incorpora `KitchenModuleGeometry`; `docs/api.md` y las pruebas se actualizan. Sin deploy.
- **Verificación ejecutada:** build del paquete compartido, `pnpm test` → 68/68, `pnpm -r typecheck` → 4/4 y build web correcto; nuevas pruebas de categoría, tamaño, orden módulo→microondas y altura. El editor 3D cargó un objeto de prueba `modulo-cocina` sin errores de consola.
- **No verificado:** revisión visual final del usuario y respuesta de Gemini con la categoría nueva; API y web siguen pendientes de publicar.

## 21-11-2026 — Ubicación semántica de los objetos detectados

- **Decisión:** tratar la foto como vista frontal: conservar el orden izquierda→derecha a lo largo de la pared del fondo y usar `nivel` y `profundidad` para altura y distancia a esa pared. Objetos en capas distintas pueden compartir hueco en planta. Los muebles apoyados en la pared se marcan como `fondo` aunque se vean en la zona media de la imagen.
- **Motivo:** el usuario aportó el análisis espacial de la foto y reportó que los modelos quedaban revueltos. El algoritmo anterior proyectaba el centro de la imagen sobre el recinto sin distinguir paredes ni alturas y desplazaba los objetos al primer hueco libre, rompiendo la disposición de la cocina.
- **Aplicación:** `packages/shared/src/photoAnalysis.ts` amplía el contrato y el prompt; `apps/web/src/features/photo-detection/usePhotoFurnitureDetection.ts` propaga o deduce los campos; `apps/web/src/features/photo-detection/photoPlacement.ts` ancla y separa por capas; `docs/api.md` y las pruebas se actualizan. Sin deploy.
- **Verificación ejecutada:** `pnpm test` → 66/66, `pnpm -r typecheck` → 4/4, `pnpm --filter web build` correcto; nuevas pruebas de anclaje, capas, orden y primer plano. Llamada directa a Gemini con la foto real: `200`/`STOP`, 5 objetos ordenados de izquierda a derecha con los campos nuevos. En navegador, con la API antigua, el detector integrado colocó el microondas en `z=0.24` y `y=1.095`, comprobando la deducción local de campos.
- **No verificado:** revisión final del usuario con la disposición completa de Gemini; la corrección de Gemini y estos cambios siguen pendientes de publicar.

## 21-11-2026 — Uso del backend desplegado en el servidor local

- **Decisión:** el lanzador `iniciar-app.bat` debe funcionar tal cual; se corrige para que detecte si hay API local en `7071` y, si no, use automáticamente el backend desplegado. Se conservan `web-remoto` y `web-local` para forzar el destino.
- **Motivo:** el usuario indicó que debe usar `iniciar-app.bat` sí o sí, pero el modo normal apuntaba siempre a `localhost:7071`, que no estaba levantado, y producía `ECONNREFUSED` en `/api/v1/auth/me` y `/api/v1/projects`.
- **Aplicación:** `iniciar-app.bat` elige el proxy antes de iniciar Vite, respeta `VITE_API_PROXY_TARGET` si ya está definida y muestra qué destino eligió. No se hizo deploy.
- **Verificación ejecutada:** ejecutar `iniciar-app.bat` sin argumentos mostró «No hay API local en 7071; se usara el backend desplegado como proxy de /api»; `/api/health` → `200` y la pantalla de inicio cargó con la sesión activa en `http://localhost:5173`.

## 21-11-2026 — Ajuste del payload de Gemini tras la prueba real

- **Decisión:** quitar `temperature` del `generationConfig`, subir `maxOutputTokens` a `8192` y hacer que `extractPhotoAnalysisText` ignore las partes de razonamiento y seleccione la última parte que sea JSON válido.
- **Motivo:** con la clave ya guardada, la API devolvió `502` «El proveedor de IA devolvió un JSON inválido». La llamada directa a Gemini (clave leída desde Azure, nunca mostrada) reveló `finishReason: MAX_TOKENS` en `gemini-3.6-flash`: el razonamiento interno agotaba los `2048` tokens y el JSON quedaba truncado. `gemini-2.5-flash` respondió `404` por no estar disponible para cuentas nuevas y `gemini-3.8-flash` devolvió `503` temporal por demanda.
- **Aplicación:** `packages/shared/src/photoAnalysis.ts` y su prueba unitaria. El prompt también pide separar encimera de alacena y devolver solo hexadecimales en colores. El ajuste temporal `GEMINI_MODEL` en Azure se restauró a `gemini-3.6-flash`; no se cambió la credencial.
- **Verificación ejecutada:** diagnóstico HTTP real contra Gemini; con el payload corregido y la foto real, Gemini devolvió `200`/`STOP` y 6 objetos válidos (estufa, campana, mueble, alacena, microondas y estantería). Localmente: `pnpm test` → 64/64, `pnpm -r typecheck` → 4/4, `pnpm --filter api build` correcto.
- **No verificado:** la respuesta de la API corregida ya desplegada y la prueba en celular. **Requiere aprobación explícita para publicar.**

## 21-11-2026 — Corrección del destino posterior al inicio de sesión

- **Decisión:** tratar `/login` y `/register` como destino inválido al calcular a dónde volver después de autenticarse; en ese caso el destino es `/`.
- **Motivo:** si la sesión expiraba mientras el usuario veía el formulario de acceso, `handleExpiredSession` guardaba `from: '/login'` y, tras iniciar sesión correctamente, la navegación volvía al mismo login. El usuario reportó que no podía avanzar. Con la cookie válida, entrar manualmente a `/` sí mostraba el inicio, lo que aisló el fallo en la redirección.
- **Aplicación:** `apps/web/src/routes/AuthScreen.tsx`, función `destination`. No se tocó la API ni la autenticación del servidor.
- **Verificación ejecutada:** `pnpm -r typecheck` (4/4) y `pnpm --filter web build` correctos. En el navegador, con un usuario de prueba real contra el backend desplegado: cerrar sesión, iniciar sesión desde `/login` y comprobar que la URL queda en `/` y se muestra el inicio con el nombre del usuario (`BROWSER_ERRORS=[]` de aplicación).
- **No verificado:** la repetición desde el celular del usuario; la credencial de Gemini sigue sin aparecer en la Function App.

## 21-11-2026 — Publicación de Gemini y corrección del despliegue de la API

- **Decisión:** publicar la web con `swa deploy` y la API con build remoto de Oryx desde una carpeta temporal sin dependencias de workspace ni secretos, después de que el primer intento con artefactos locales dejara la Function App sin funciones registradas.
- **Motivo:** el usuario aprobó el despliegue tras configurar la credencial. El paquete construido en Windows no incluía el cliente Prisma generado para Linux, por lo que el host no cargaba ninguna función y `/api/health` respondía `404`. El build remoto en Debian genera el cliente correcto y restaura el registro de funciones.
- **Aplicación:** web publicada en `https://delightful-plant-05955d71e.4.azurestaticapps.net`; API publicada en `floorplan-api-fsuni` (Linux, Node 22, plan Consumption) con 21 funciones, incluida `photoAnalysis`. El repositorio quedó sin cambios de código: el ensamblado temporal se hizo fuera de él y se borró.
- **Verificación ejecutada:** `swa deploy` (`exit=0`); build remoto de la API (`exit=0`) con lista de 21 funciones; `GET /api/health` → `200 {"status":"ok","service":"floorplan-api"}`; `POST /api/v1/photo-analysis` sin sesión → `401`; `scripts/api-smoke.ps1 -Base https://delightful-plant-05955d71e.4.azurestaticapps.net/api` → **56/56**. No se imprimió ni guardó ningún secreto; la comprobación de ajustes solo leyó nombres.
- **No verificado:** la comprobación de nombres de ajustes de la Function App no encontró `GEMINI_API_KEY`, así que la respuesta real de Gemini sigue sin validarse; tampoco hay prueba en celular físico. La limpieza local de los usuarios `@fsuni.test` del smoke falló porque esta máquina no puede alcanzar el MySQL de Azure por firewall; quedan dos usuarios de prueba en la base de desarrollo.

## 21-11-2026 — Gemini Flash para análisis de fotos con revisión humana

- **Decisión:** sustituir COCO-SSD como motor principal por Gemini Flash en el backend, con salida JSON estructurada y validación en el paquete compartido; COCO-SSD queda como respaldo. La credencial se configura como *app setting* `GEMINI_API_KEY` de Azure Functions y nunca se versiona ni se envía al navegador.
- **Motivo:** el usuario reportó que no se reconocen encimeras, muebles a medida ni otros elementos de una cocina. COCO-SSD solo conoce un conjunto cerrado de clases y traducir más etiquetas locales no resuelve escenas completas; el objetivo comercial exige análisis de imagen consistente, sin perder la revisión humana antes de aplicar cambios al plano.
- **Alternativas evaluadas:** seguir ampliando el catálogo COCO-SSD (descartada: parche limitado a objetos conocidos), sustituir el modelo local sin revisión (descartada: los recuadros y categorías requieren validación) y enviar la clave desde el cliente (descartada: expondría el secreto en el bundle). El modo `VITE_AUTH_MODE=test` omite la llamada al proveedor para no generar coste durante pruebas locales.
- **Aplicación:** `POST /api/v1/photo-analysis` exige sesión, acepta JPEG/PNG/WEBP en base64 y devuelve `objects[]`, colores y notas normalizados. El cliente reescala la imagen, muestra el origen de cada detección y aplica solo lo confirmado en el modal. Se añadieron las categorías `encimera` y `mueble` con modelos 2D/3D. El paquete compartido compila a JS para Node y conserva la condición `source` para Vite.
- **Verificación ejecutada:** `pnpm -r typecheck` (4/4), `pnpm test` (64/64: 51 compartidas y 13 web), `pnpm --filter api build`, `pnpm --filter web build`, importación Node del servicio compilado y registro de la nueva función en `apps/api/dist`. Con Core Tools portátil, `/api/health` → `200` y `POST /api/v1/photo-analysis` sin sesión → `401`. En Vite con `VITE_AUTH_MODE=test`, registro local, creación de proyecto y carga de `/editor-2d` sin errores de consola.
- **No verificado en ese momento:** respuesta real de Gemini (faltaba la clave), precisión con la foto del usuario, apariencia de los modelos en 3D, prueba en celular y deploy. El despliegue se ejecutó después, según la entrada inmediatamente superior.

## 21-11-2026 — Borrado de muebles generados desde foto

- **Decisión:** añadir una operación de borrado de muebles en el plano y exponerla en los paneles 2D y 3D, además del atajo `Supr`.
- **Motivo:** el usuario pudo confirmar que el microondas ya se reconoce, pero no podía quitar los objetos creados por detecciones falsas. Borrar muebles es necesario para corregir el resultado de cualquier modelo, no solo de COCO.
- **Alternativas evaluadas:** borrar solo desde la revisión previa a aplicar (insuficiente: el problema aparece después de guardar) y eliminar la habitación completa (descartado: destruye muros y otros muebles).
- **Aplicación:** `removeFurnitureFromPlan` respeta el bloqueo; `deleteFurniture` se usa en ambos editores y limpia la selección activa.
- **Verificación ejecutada:** `pnpm -r typecheck` (4/4), `pnpm test` (57/57) y `pnpm --filter web build` correctos, con la advertencia conocida de chunks mayores a 500 kB. Instancia nueva de Vite sin errores de consola; la instancia previa en `5173` requiere reinicio por caché del módulo compartido.
- **No verificado:** prueba táctil en celular y repetición con la foto del usuario.

## 21-11-2026 — Filtrar objetos pequeños y ampliar el catálogo de cocina

- **Decisión:** mantener COCO-SSD, pero aceptar solo clases que representen muebles o electrodomésticos de la app; ampliar el catálogo con microondas, horno, fregadero, estufa, campana y alacena; mostrar la clase COCO original en la revisión y usar umbrales de confianza por clase.
- **Motivo:** en la prueba del usuario el microondas apareció como «Otro» y dos objetos sin sentido —probablemente frascos— se crearon como cubos. COCO sí conoce `microwave`, `oven` y `sink`, pero el mapa local los ignoraba y el fallback `otro` convertía cualquier detección en mueble.
- **Alternativas evaluadas:** integrar visión multimodal con API key (diferida: añade coste, latencia y un secreto que debe vivir fuera del repo) y conservar el fallback `otro` (descartada: produce cubos y ruido). El marcado guiado sigue disponible como tercera vía si el usuario lo pide.
- **Aplicación:** `photoFurniture.ts` centraliza el catálogo ampliado, el descarte de clases no muebles y los umbrales; `usePhotoFurnitureDetection.ts` filtra antes de generar recortes; `FurnitureFromPhotoModal.tsx` muestra la clase y la confianza; `ProceduralFurniture.tsx` y `FurnitureIcons.tsx` añaden los modelos correspondientes.
- **Verificación ejecutada:** `pnpm -r typecheck` (4/4), `pnpm test` (56/56) y `pnpm --filter web build` correctos, con la advertencia conocida de chunks mayores a 500 kB. Recarga de `http://localhost:5173/register` sin errores de consola.
- **No verificado:** reproducir la foto de cocina del usuario, apariencia de los nuevos modelos en 3D, prueba en celular físico y deploy. COCO-SSD sigue sin reconocer muebles a medida ni escenas completas de forma fiable.

## 21-11-2026 — Catálogo compartido y una sola operación para aplicar detecciones de foto

- **Decisión:** ampliar el catálogo de muebles reconocibles, usar el recuadro de la imagen como guía de posición y aplicar todas las detecciones confirmadas en un único `commit`; cuando exista un mueble del mismo tipo, sustituirlo conservando su `id` y respetando los bloqueos.
- **Motivo:** el reporte del usuario mostraba tres fallos concretos: `refrigerator`, `vase` y `potted plant` no se traducían a categorías de la app, la cama se creaba con medidas intercambiadas y el centro calculado desde el recuadro se descartaba; además, el flujo solo agregaba muebles y el grupo 3D elevaba geometrías que ya partían del suelo.
- **Alternativas evaluadas:** seguir agregando muebles sin detectar duplicados (descartada: acumula objetos del mismo tipo), colocar cada detección en el centro exacto de la habitación (descartada: ignora la foto) y hacer un `commit` por mueble (descartado: deja estados intermedios si falla una sustitución).
- **Aplicación:** `packages/shared/src/photoFurniture.ts` centraliza categorías, nombres, tamaños, correspondencia por tipo y supresión de recuadros solapados. `applyFurnitureUpdatesInRoom` y `applyFurnitureUpdates` envían altas y reemplazos juntos desde el modal. `photoPlacement.ts` busca posiciones válidas cerca del recuadro, excluye los muebles que se van a sustituir y tolera puntos sobre el contorno. `ProceduralFurniture.tsx`, `FurnitureIcons.tsx` y `Furniture.tsx` añaden modelos de refrigerador y florero, corrigen la cama y apoyan la geometría en el suelo.
- **Verificación ejecutada:** `pnpm -r typecheck` (4/4), `pnpm test` (54/54) y `pnpm --filter web build` correctos, con la advertencia conocida de chunks mayores a 500 kB. La recarga de `http://localhost:5173/register` no produjo errores de consola. `git diff --check` sin errores de whitespace.
- **No verificado:** exactitud con fotos reales, apariencia de los modelos en escena 3D y prueba en celular físico. No se ejecutó `swa deploy` para este cambio; el sitio desplegado sigue en la versión anterior.

## 21-11-2026 — Mejora pendiente del reconocimiento por foto

- **Decisión:** no modificar el reconocimiento por foto en el push actual; dejar registrado el reporte del usuario para abordarlo por separado, con diagnóstico ejecutado y verificación propia.
- **Motivo:** el usuario necesita que su compañero pruebe primero el estado funcional del login local y los cambios ya integrados. Los síntomas reportados —refrigeradores, camas y floreros mal modelados, objetos detectados mal ubicados y ausencia de sustitución de muebles existentes del mismo tipo— todavía no fueron reproducidos por el agente.
- **Aplicación:** `docs/uso-ia.md` registra el reporte; `README.md` y `docs/instalacion-portatil.md` aclaran el arranque con login. No hay cambios en el código de detección en este commit.
- **Verificación ejecutada:** no aplica: no se hizo código nuevo para esta mejora. El estado verificado sigue siendo el registrado en `da8d9f7`.
- **No verificado:** causa real, alcance y corrección de los tres síntomas reportados.

## 21-11-2026 — Proxy opcional al backend desplegado para desarrollo local

- **Decisión:** permitir que el proxy `/api` de Vite apunte al origen desplegado mediante `VITE_API_PROXY_TARGET` y exponer el modo `iniciar-app.bat web-remoto`. El modo por defecto conserva la API local en `localhost:7071`.
- **Motivo:** desde la red actual la API local arranca pero Prisma no alcanza la MySQL de Azure (`Can't reach database server ...:3306`), así que registro e inicio de sesión fallan con `500`. El backend desplegado sí tiene base de datos y permite crear cuenta. Su cookie fija `Domain=<origen Azure>` y `Secure`, por lo que el navegador en `http://localhost` la descartaba; el proxy de desarrollo ahora elimina ambos atributos para que la sesión quede ligada al host local.
- **Alternativas evaluadas:** usar solo el sitio desplegado (descartada como única opción: el usuario necesita probar la web local) y autorizar una IP en el firewall de Azure (usada solo de forma temporal para limpiar los usuarios ficticios; la regla fue eliminada, sin dejar accesos permanentes ni credenciales en el repositorio).
- **Aplicación:** `vite.config.ts` lee la variable de entorno y adapta la cookie de sesión en desarrollo; `iniciar-app.bat` ofrece el modo `web-remoto`; la documentación de instalación explica ambos caminos.
- **Verificación ejecutada:** `pnpm -r typecheck` (4/4), `pnpm test` (45/45) y `pnpm --filter web build` correctos. En `http://localhost:5173` se registró un usuario temporal, se cargaron proyectos con `200`, se cerró sesión y se volvió a ingresar con `200`, sin errores de consola. Se borraron 9 usuarios `@fsuni.test` y se retiró la regla temporal del firewall; conteos finales: `users:1, projects:1, plans:0, shareLinks:0`.
- **No verificado:** la prueba en celular físico.

## 21-11-2026 — Documentar la prueba en celular y cerrar contradicciones documentales

- **Decisión:** publicar un procedimiento único y reproducible para la prueba pendiente en celular físico (`docs/prueba-celular.md`) y mantener los documentos alineados con el estado real del código y del despliegue.
- **Motivo:** el visor compartido ya estaba verificado por HTTP y navegador headless en escritorio, pero un compañero no podía repetir la prueba en un teléfono sin instrucciones, y tres documentos seguían describiendo un estado superado (PNG «exportados», integración «verificada en local» y migración en singular).
- **Aplicación:** entrada nueva en `docs/uso-ia.md` y en esta bitácora con fecha 21-11-2026; documento de prueba con pasos, controles esperados y formato de registro; correcciones en `README.md` y `onboarding-nuevo-miembro.md`; casilla nueva en el checklist de `docs/uso-ia.md`.
- **Verificación ejecutada:** no se ejecutaron pruebas, builds ni deploys: los cambios son exclusivamente documentales. El estado verificado del código sigue siendo el de la entrada del 19-11-2026 (`typecheck` 4/4, tests 45/45, build y `swa deploy` correctos).
- **No verificado:** la prueba en celular físico; requiere un dispositivo real y debe ejecutarla el estudiante.

## 19-11-2026 — Reanudación del proyecto activo al abrir los editores

- **Decisión:** al entrar directamente en `/editor-2d` o `/editor-3d` sin un proyecto activo en memoria, se reanuda el proyecto guardado más reciente en vez de mostrar el plano vacío «Proyecto nuevo». El modo de prueba local queda excluido y no se reanuda nada si hay cambios sin guardar.
- **Motivo:** *Compartir* y *Guardar* necesitan `currentProjectId`. El proveedor se reinicia al recargar la página, de modo que una URL directa al editor dejaba el botón deshabilitado aunque la cuenta tuviera proyectos.
- **Alternativas evaluadas:** habilitar el botón sin proyecto (descartada: `ShareModal` exige `projectId`) y recordar el último proyecto en `localStorage` (descartada: ampliaría el almacenamiento local previsto solo para importación y modo de prueba).
- **Aplicación:** hook `useRestoreActiveProject`, apoyo en `mostRecentProject` con desempate estable y uso en ambos editores; el botón sin proyecto muestra ahora una explicación. La verificación reveló además hooks condicionales en `Furniture.tsx` al pasar de plano vacío a plano con habitaciones; el retorno anticipado se movió después de los hooks.
- **Verificación ejecutada:** `pnpm -r typecheck` (4/4), `pnpm test` (45/45), `pnpm --filter web build` y `swa deploy` (`exit=0`). En el sitio desplegado, al abrir `/editor-3d` directamente se reanudó el proyecto, *Compartir* quedó habilitado, el modal abrió con el nombre correcto y no hubo errores de navegador; los usuarios ficticios se borraron al terminar.
- **No verificado:** la prueba desde un celular físico.

## 19-11-2026 — Visor público de solo lectura en /ver/:token

- **Decisión:** la propiedad se muestra al comprador en una ruta pública `/ver/:token`, fuera de las rutas protegidas, que consulta `GET /api/v1/shared/{token}` sin cookies (`credentials: 'omit'`) y dibuja el plano en una escena 3D de solo lectura. La escena no usa el estado editable de `ProjectContext`: no hay historial, autosave, `localStorage`, selección ni arrastre de muebles.
- **Motivo:** el producto se orientó a inmobiliarias (véase la entrada del 17-11-2026) y el comprador no tiene cuenta ni debe poder alterar el plano. Un endpoint público sin cookie, además, evita depender de cookies de terceros si la web y la API quedan en dominios distintos.
- **Alternativas evaluadas:** reutilizar el editor con una bandera de solo lectura (descartada: deja el historial, el autosave y los controles de edición al alcance del visitante) y exigir una cuenta al comprador (descartada: contradice el caso de uso de un cliente remoto que solo mira).
- **Aplicación:**
  - `apps/web/src/lib/api/sharedPlanClient.ts` valida la respuesta en ejecución y traduce los errores a mensajes para el usuario (enlace no disponible, sin conexión); el token no se escribe en la consola ni en los mensajes. Pruebas en `sharedPlanClient.test.ts`.
  - `SharedPlanScreen.tsx` y `sharedPlanScreen.css`: nombre de la propiedad, selector Orbital/Primera persona, volver al inicio y estados de carga y error con los componentes reutilizables. La escena no usa el estado editable ni escribe en `localStorage`.
  - `App.tsx` registra la ruta pública fuera de los proveedores privados.
  - `docs/api.md` documenta el contrato del endpoint público, implementado en la API según la entrada del 17-11-2026.
- **Verificación:** no se registraron resultados de pruebas en el commit original; las pruebas del cliente, el typecheck y el build se ejecutan sobre el árbol integrado antes del push y se registran en `docs/uso-ia.md`.
- **No verificado:** el uso del visor desde un celular real.

## 19-11-2026 — Control táctil en primera persona

- **Decisión:** en dispositivos táctiles la primera persona se controla con un joystick virtual (movimiento) y el arrastre de un dedo (mirada), sin `PointerLockControls`. En escritorio se mantuvieron las flechas y el mouse. La conversión del desplazamiento del joystick en un vector de movimiento quedó como función pura en `packages/shared`.
- **Motivo:** un comprador remoto probablemente abrirá el enlace desde el celular, donde no existen el cursor bloqueado ni las flechas del teclado.
- **Aplicación:**
  - `TouchControls.tsx` y `touchControls.css` (componente reutilizable), integrados en `FirstPersonView.tsx`, `Scene3D.tsx` y `Editor3DScreen.tsx`, con ajustes de estilo en `editorWorkspace.css`.
  - `packages/shared/src/floorplan/navigation.ts` con su prueba en `navigation.test.ts` (zona muerta y saturación del joystick).
  - La cámara conserva la altura fija `EYE_HEIGHT_M` y la misma colisión con muros que las flechas; la escena mantiene el límite de `devicePixelRatio`.
- **Verificación:** no se registraron resultados de pruebas en el commit original; las pruebas de `navigation.test.ts`, el typecheck y el build se ejecutan sobre el árbol integrado antes del push.
- **No verificado:** fluidez, rotación horizontal y vertical, y uso simultáneo del joystick y la mirada en un celular real.

## 19-11-2026 — La web consume los enlaces compartidos

- **Decisión:** el dueño gestiona el enlace desde Inicio o desde cualquiera de los dos editores; un visitante anónimo abre `/ver/:token` en una vista 3D de solo lectura. `/shared/:token` se conserva como alias de los enlaces generados antes de la integración. Las rutas públicas se montan fuera de `AuthProvider` y `ProjectProvider`.
- **Motivo:** el plazo del compañero era hoy y el backend ya estaba publicado. Si la ruta pública quedara dentro de los proveedores, `ProjectProvider` pediría `/api/v1/projects`, recibiría `401` y `AuthContext` redirigiría al comprador a `/login`.
- **Aplicación:**
  - Ante la duplicidad de visores se conservó `SharedPlanScreen.tsx` del compañero: valida la respuesta con `sharedPlanClient.ts` (`credentials: 'omit'`), incluye `TouchControls` y no usa el estado editable. Nuestro visor anterior quedó descartado.
  - `shareApi.ts` centraliza los tres endpoints de gestión sobre `apiRequest`; en el `POST` sin fecha no se envía `body`, y con fecha se envía ISO 8601 con zona horaria. La lectura pública vive solo en `sharedPlanClient.ts`.
  - El modal consulta estado con `GET`, permite crear o regenerar con caducidad opcional, muestra el token una sola vez y revoca con confirmación. Regenerar invalida el token anterior, coherente con la transacción del backend. La URL copiada apunta a la ruta pública `/ver/` con el token al final.
  - El botón se deshabilita en el modo de prueba local (`VITE_AUTH_MODE=test`), porque allí no hay sesión real ni proyectos en la API.
- **Verificación ejecutada:** `pnpm -r typecheck` (4/4), `pnpm test` (31/31), `pnpm --filter web build` y deploy con `swa deploy` correctos; `/api/health` → `200`; smoke completo → **56/56** contra el dominio público y limpieza de los usuarios de prueba. En navegador, los tokens malformado e inexistente mostraron error sin redirección a login. El 19-11-2026 se amplió con navegador headless: un enlace válido con plano real cargó `/ver/:token` sin sesión (`200` con `no-store`, lienzo 3D y nombre de la propiedad, sin errores de consola) y, desde la web desplegada, se inició sesión y se creó el enlace pulsando *Compartir* en Inicio, obteniéndose una URL `/ver/...` activa. Los usuarios ficticios se borraron al terminar.
- **No verificado:** la visualización del enlace desde un celular físico real y la fluidez de los controles táctiles en ese dispositivo. Queda para la prueba final del Hito 3.

## 18-11-2026 — Despliegue con mismo origen en Azure

- **Decisión:** publicar la web en un Azure Static Web App y vincular la Function App como backend, de modo que web y `/api/*` compartan `https://delightful-plant-05955d71e.4.azurestaticapps.net`. Se descartó usar dominios distintos (habría exigido CORS explícito y cookie `SameSite=None`).
- **Motivo:** es la opción más simple y segura para el comprador remoto: no hay preflight CORS y la cookie de sesión sigue `HttpOnly` + `Secure` + `SameSite=Lax`.
- **Ajustes necesarios y por qué:**
  - La Function App se creó en Linux (`westus2`, Node 22, Consumption) con build remoto de Oryx. La primera versión en Windows no cargó las funciones y Linux Consumption no está disponible en Chile Central; la política de la suscripción solo permite regiones como `westus2`.
  - `apps/api/package.json` lleva `postinstall: prisma generate`: Oryx ejecuta `npm install` y luego `tsc`, y sin el hook el cliente Prisma no existe y la compilación falla.
  - El Static Web App se cambió a plan **Standard** porque "bring your own functions" no está disponible en el plan Free. El vínculo se hizo con `az staticwebapp functions link`.
  - `apps/web/public/staticwebapp.config.json` aporta el `navigationFallback` del enrutador SPA.
  - Firewall de MySQL con IP de desarrollo y `AllowAzureServices`; se eliminó la regla abierta temporal. TLS obligatorio (`require_secure_transport=ON`, `TLSv1.2/TLSv1.3`). CORS sigue configurado por `CORS_ORIGINS`, pero en producción no se usa porque no hay cruce de orígenes.
- **Verificación ejecutada:** build remoto exitoso con las 18 funciones listadas; `GET /api/health` → `200` en el dominio del SWA; `scripts/api-smoke.ps1 -Base https://delightful-plant-05955d71e.4.azurestaticapps.net/api` → **56/56**; limpieza de los usuarios `@fsuni.test`. La Function App directa queda con autenticación "Azure Static Web Apps (Linked)" y no debe llamarse por separado.
- **No verificado:** recorrido 3D del enlace público desde un celular real (el contrato HTTP sí se validó con la suite).

## 17-11-2026 — Replanteo hacia visor de propiedades para inmobiliarias

- **Decisión:** Floorplan Studio pasó a ofrecerse a inmobiliarias como alternativa para compradores que no pueden visitar la propiedad: la inmobiliaria publica una tipología y el comprador la recorre en 3D desde un enlace de solo lectura, principalmente en el celular. La edición de muros se conservó como herramienta de autoría para casos no estándar y ampliaciones. Esta entrada reemplaza lo dispuesto el 12-11-2026, que dejaba fuera de alcance los enlaces compartibles y la modificación del esquema Prisma.
- **Motivo:** la construcción de casas y departamentos es en su mayoría estándar, por lo que el valor para el cliente está en recorrer y dimensionar la propiedad, no en construir muros. El segmento no contradice el Hito 1, que ya incluía a los corredores de propiedades.
- **Alternativas evaluadas:** modo calco (pasó a hoja de ruta: con la carga de modelos a cargo del equipo, las plantillas bastan para la demostración); segundo piso real en 3D (hoja de ruta: exige cambiar el modelo compartido y el esquema); variantes y comparación de terminaciones (hoja de ruta).
- **Aplicación:** plantillas como catálogo inicial de tipologías, modo presentación y primera persona con control táctil, y visor público en `/ver/:token`. La tabla de enlaces, los endpoints y la modificación del esquema Prisma los implementó FSUni el 17-11-2026 (véase la entrada siguiente).
- **Pendiente:** recorrido guiado con superficie por recinto, manual y video. El botón Compartir, los endpoints y el despliegue en Azure quedaron resueltos en entradas posteriores.

## 17-11-2026 — Enlaces públicos de solo lectura

- **Decisión:** añadir `ShareLink` con `tokenHash`, `expiresAt` opcional y `revokedAt` opcional, y cuatro endpoints: gestión autenticada bajo `/api/v1/projects/{projectId}/share` y lectura pública en `/api/v1/shared/{token}`. El contrato se escribió primero en `docs/api.md`.
- **Motivo:**
  - La app se ofrecerá a inmobiliarias: un comprador remoto necesita abrir un enlace sin cuenta ni cookie y recorrer el plano en 3D desde el celular.
  - Guardar solo `SHA-256(token)` evita que un volcado de la base permita suplantar enlaces; el token de 256 bits se entrega una única vez y no se puede recuperar con la `GET` de gestión.
  - Un `404` idéntico para token inexistente, revocado o vencido impide distinguir estados del enlace; el formato inválido sí se responde `400` porque no revela información del recurso.
  - Regenerar revoca el enlace anterior en la misma transacción: así solo un token es válido a la vez.
  - `expiresAt` se recibe opcionalmente en el cuerpo del `POST` y se valida como ISO 8601 futura; sin valor, el enlace no caduca.
- **Aplicación:**
  - Nueva migración `20261117120000_add_share_links` y `db/init.sql` sincronizado. La migración inicial no se modificó.
  - Capas respetadas: `functions/shares.ts` → `services/share.service.ts` → `repositories/share.repository.ts`, con proyecciones públicas en `repositories/selects.ts`. El token se valida antes de consultar la base.
  - La respuesta pública devuelve solo `project.name` y `plan.{name,data,updatedAt}` del plano más reciente, con `Cache-Control: no-store`; nunca ids, correos ni hashes.
  - Suite versionada `scripts/api-smoke.ps1` (56 comprobaciones) y limpieza `apps/api/scripts/cleanup-test-users.mjs`.
- **Verificación ejecutada:** respaldo lógico previo en `C:\Users\ferna\AppData\Local\Temp\opencode\backups\`; `prisma migrate deploy` aplicó la migración en Azure MySQL y `migrate status` dice `Database schema is up to date`; `prisma validate` y `generate` correctos; `pnpm --filter api typecheck` y `build` sin errores; API local con las 4 funciones registradas; **56/56 comprobaciones** contra Azure MySQL, con borrado de los dos usuarios `@fsuni.test` al terminar.
- **No verificado en su momento:** la web consumiendo estos endpoints y el despliegue en Azure. El despliegue y el smoke de la API se verificaron el 18-11-2026 (entrada correspondiente); el consumo desde la web se integra y verifica en esta sesión.

## 17-11-2026 — CORS en la API e integración de los commits del compañero

- **Decisión:** conservar la implementación web que el compañero subió a `origin/main` (repositorios API/localStorage, importación de proyectos antiguos, modo presentación 3D y autenticación con pantallas propias) y conservar de nuestro trabajo los cambios de API que no existían en el remoto: CORS, `SameSite` configurable y `health` envuelto por `handle`.
- **Motivo:**
  - `git fetch` mostró los commits `29d514a` (modo presentación) y `966b8d9` (persistencia remota) sobre `421a8bf`. El segundo cubría la misma área que nuestro trabajo local sin commitear y era más completo, así que sobrescribirlo habría destruido funcionalidad del compañero.
  - La regla del equipo prohíbe copiar el snapshot de GitHub encima de la carpeta: la integración se hizo con `git fetch` + `git rebase origin/main`.
- **Aplicación:**
  - Commit local `94e1b03` rebaseado sobre `origin/main` como `c019691`; en los 15 archivos en conflicto se conservó la versión del compañero para la web y la documentación, y se mantuvieron `apps/api/src/lib/cors.ts`, `apps/api/src/functions/cors.ts`, `http.ts`, `session.ts`, `health.ts` y `local.settings.json.example`.
  - `vite.config.ts` combina el proxy `/api` del compañero con `envDir: '../../'` para leer el `.env` de la raíz; se ajustó la referencia a `VITE_API_BASE_URL`.
  - Se eliminó `apps/web/src/lib/api.ts`: quedó sin uso porque la versión final usa `lib/api/httpClient.ts`.
  - CORS: lista `CORS_ORIGINS`, origen exacto con credenciales, preflight `OPTIONS /api/v1/{*rest}` y cabeceras también en errores. `SESSION_COOKIE_SAME_SITE=None` fuerza `Secure`.
  - Documentación actualizada para dejar de afirmar “sin CORS” y para registrar que la integración web ya se verificó en ejecución.
- **Verificación ejecutada:**
  - `pnpm -r typecheck` (4/4), `pnpm test` (31/31) y `pnpm --filter api build` sin errores sobre el árbol ya rebaseado.
  - Preflight desde `http://localhost:5173`: `204` con `Access-Control-Allow-Origin`, `Allow-Credentials: true` y métodos `GET,POST,PATCH,DELETE,OPTIONS`; sin cabecera CORS para un origen no listado; ruta protegida sin sesión: `401` con cabeceras CORS.
  - El recorrido completo en navegador (registro → plantilla → edición → recarga → aislamiento entre cuentas) se ejecutó el 13-11-2026 sobre la integración anterior; los datos de prueba se borraron. **Queda repetirlo sobre la versión final tras el rebase** y verificar el build de producción web.
- **Pendiente:** despliegue en Azure, colección de pruebas de API, documento técnico, manual, video y exportación de los PNG.

## 14-11-2026 — Persistencia remota de proyectos y planos

- **Decisión:** la API pasó a ser el repositorio normal de proyectos y planos de la web. `localStorage` quedó para importar proyectos históricos y para el modo de prueba local de desarrollo; no se mantuvieron escrituras remotas y locales simultáneas para proyectos nuevos.
- **Aplicación:** se implementaron `ProjectRepository`, `ApiProjectRepository` y `LocalStorageProjectRepository`; el contexto usó la API por defecto. Se añadieron apertura, alta, renombrado, duplicación «Piso 2», borrado con confirmación, importación local con resultado por proyecto y confirmación aparte para borrar copias importadas. El autosave se programó con debounce de 1,5 s, cola serial y reintento; el indicador cambió a «Guardado» solo tras una respuesta exitosa. El plano y el historial siguieron en `ProjectContext`.
- **Contrato observado:** los proyectos usaron `GET/POST /api/v1/projects` y `GET/PATCH/DELETE /api/v1/projects/{projectId}`; los planos usaron `POST /api/v1/projects/{projectId}/plans`, `GET /api/v1/plans/{planId}` y `PATCH /api/v1/plans/{planId}`. El nombre admitió 1–120 caracteres; el cuerpo de API, hasta 1 000 000 de caracteres. El proyecto no tuvo un campo independiente de nivel ni una restricción de nombre único; el cliente infirió «Piso N» desde el nombre. No se modificaron `apps/api`, `packages/shared` ni el esquema Prisma.
- **Verificación ejecutada:** `pnpm test` pasó (31 pruebas), `pnpm typecheck` pasó en los cuatro paquetes y `pnpm --filter web build` pasó; el build informó chunks mayores a 500 kB. Los archivos de código modificados quedaron por debajo de 500 líneas y `git diff --check` pasó.
- **Pendiente de verificación:** no se probó la integración de proyectos y planos contra una API activa ni se recorrieron en navegador las operaciones remotas. La API no configura CORS; el proxy de Vite cubrió desarrollo same-origin, pero un despliegue cross-origin requirió configurar CORS en la API.

## 13-11-2026 — Autenticación web y modo de prueba local

- **Decisión:** la web consume los endpoints de autenticación existentes de la API usando la cookie HttpOnly; las credenciales de sesión no se guardan en Web Storage. Para facilitar las pruebas visuales sin API o base de datos, se añade un modo simulado que solo se activa en desarrollo mediante `VITE_AUTH_MODE=test`.
- **Motivo:** poder desarrollar y recorrer las pantallas cuando el backend o MySQL no están disponibles sin confundir una sesión simulada con una cuenta o una sesión real.
- **Aplicación:**
  - El cliente usa `GET /api/v1/auth/me`, `POST /api/v1/auth/login`, `POST /api/v1/auth/register` y `POST /api/v1/auth/logout`; las peticiones incluyen credenciales. El proxy de Vite reenvía `/api` a `http://localhost:7071` en desarrollo.
  - El modo de prueba simula usuario, ingreso, registro y salida en memoria; no llama a la API, crea cuentas ni persiste sesión. `import.meta.env.DEV` impide activar esta simulación en builds de producción. El formulario informa explícitamente que es una sesión no real.
  - El modo se activa temporalmente en PowerShell con `$env:VITE_AUTH_MODE="test"; pnpm dev:web`; `.env.example` mantiene el valor vacío por defecto. La persistencia de proyectos y planos permanece local y separada de esta autenticación.
  - Validaciones de correo, contraseña y nombre en cliente replican las reglas leídas del backend (correo hasta 191 caracteres, contraseña de 8–72 y nombre de usuario de 2–80). Se añadieron tests puros en `packages/shared`.
- **Cambio observable:** la autenticación real sigue siendo el comportamiento normal cuando la bandera está vacía. La API devuelve errores `{ error: string }`, no provee `code` ni errores por campo, y no tiene CORS configurado; los errores por campo del cliente se derivan de mensajes de validación actuales. El proxy resuelve el origen local, pero un despliegue cross-origin aún requiere configurar CORS en la API.
- **Verificación ejecutada:** `pnpm test` (31 pruebas), `pnpm typecheck`, `pnpm --filter web typecheck` y `pnpm --filter web build` pasaron; el build advierte sobre chunks mayores a 500 kB. En navegador se verificaron la pantalla de login en modo de prueba y el ingreso simulado al gestor. `git diff --check` pasó.
- **Limitaciones de verificación:** `http://localhost:7071/api/health` no respondió; registro, login y cierre de sesión contra la API y su cookie no se probaron en ejecución. No se conectó la persistencia de proyectos/planos a la API y no se modificaron `apps/api` ni el esquema Prisma.

## 13-11-2026 — Modo Presentación y navegación 3D en primera persona

- **Decisión:** mantener el Modo Presentación y el recorrido en primera persona como estados transitorios del cliente. No se escriben en `ProjectContext`, el historial, el plano persistido ni Prisma. La cámara orbital previa se restaura al salir de primera persona.
- **Motivo:** ofrecer recorridos de visualización sin exponer controles de edición y facilitar la navegación desde una posición segura del edificio, conservando el modelo compartido como única fuente de datos persistentes.
- **Aplicación:**
  - El Modo Presentación oculta paneles, barras de edición e instrucciones; conserva Orbital/Primera persona y etiquetas. Al salir restaura cómo estaban los paneles. Escape sale salvo cuando `document.pointerLockElement` está activo, para que el navegador libere primero el cursor.
  - `packages/shared` exporta `findSpawnPoint(plan)`: selecciona la habitación de mayor área, prefiere su centroide cuando es válido y, si no, busca en grilla el punto interior más despejado. Considera el espesor de muro y el rectángulo de cada mueble, exige 0,5 m de holgura y orienta el yaw hacia el vértice más lejano. Devuelve `null` si no hay habitaciones o no se encuentra un punto que cumpla el despeje.
  - El suelo de la escena está en `y = 0,025 m`; con `EYE_HEIGHT_M = 1,7`, la cámara se mantiene a `y = 1,725 m`. No hay salto ni gravedad. El near se fija en 0,2 m y el pitch se limita a ±80°.
  - La primera persona usa `PointerLockControls` para mirar con mouse y flechas para avanzar/retroceder y girar. El movimiento se calcula con delta de tiempo, normaliza entradas simultáneas y previene el scroll; los atajos y la selección/edición quedan desactivados durante el recorrido. Un botón reposiciona la cámara en el spawn.
  - `resolveMovement(from, to, walls, radius)` trata al usuario como un círculo de 0,25 m contra segmentos con su grosor. Usa subpasos para evitar atravesar muros en movimientos largos y proyecta el movimiento restante para deslizarse por ellos. Los vanos se conservan como segmentos ausentes y no se agregan colisiones con muebles.
- **Cambio observable:** planos sin habitaciones muestran el aviso «Este plano aún no tiene habitaciones» y la cámara usa el centro de la escena como fallback. El spawn se calcula en metros; al renderizar se aplica el mismo centrado de coordenadas que el resto de la escena 3D.
- **Verificación:** `pnpm test` (27 pruebas), `pnpm --filter web typecheck`, `pnpm --filter @floorplan/shared typecheck` y `pnpm --filter web build` pasaron; el build conserva la advertencia de chunks mayores a 500 kB. En el navegador integrado se verificaron el aviso de plano vacío, flechas sin scroll y los paneles del Modo Presentación. Los tests de shared cubren spawn en las dos plantillas y Hogar genérico, plano vacío, colisión con muro, deslizamiento diagonal y cruce de vano.
- **Limitaciones de verificación:** `pnpm typecheck` global continúa fallando en `apps/api` por problemas de tipos de Prisma, dependencias `bcryptjs`/`jose` y un `unknown` en `auth.service.ts`, no por web/shared. El navegador integrado rechazó Pointer Lock; la mirada con cursor realmente capturado queda pendiente de prueba en navegador compatible. La prueba interactiva se hizo con un plano vacío.

## 13-11-2026 — Refactor de la API en capas (rutas → servicios → repositorios)

- **Decisión:** reorganizar `apps/api/src` en tres capas con responsabilidades separadas: `functions/` (rutas/controladores), `services/` (reglas de negocio) y `repositories/` (acceso a datos con Prisma). Eliminar `lib/access.ts` y dejar las proyecciones de columnas en `repositories/selects.ts`.
- **Motivo:**
  - `onboarding-nuevo-miembro.md` establece la arquitectura por capas como **criterio de evaluación explícito** y prohíbe consultas a la base desde el controlador. Antes del refactor, los tres archivos de rutas hacían 12 consultas directas a Prisma (auth 3, plans 4, projects 5).
  - Hacerlo ahora, con ~600 líneas de API, es más barato y seguro que después de integrar la web, cuando los mismos archivos se tocarían otra vez con más superficie de error.
- **Alternativas evaluadas:**
  - *Dejar la lógica en los handlers y solo documentar las capas:* descartado porque el código contradiría el diagrama y el criterio de evaluación.
  - *Posponer el refactor hasta después de CORS e integración web:* descartado por el riesgo de rehacer trabajo y romper un flujo ya verificado cerca de la entrega.
  - *Capa de servicios que llame a Prisma directamente (sin repositorios):* descartado porque mantendría SQL fuera de la capa de datos y no cumpliría la regla.
- **Aplicación:**
  - `repositories/{user,project,plan}.repository.ts`: único lugar que importa `prisma`; devuelven datos o `null` y no conocen códigos HTTP.
  - `services/{auth,project,plan}.service.ts`: credenciales, unicidad de correo (409), reglas de propiedad (404 si el recurso es ajeno) y operaciones de dominio.
  - `functions/{auth,projects,plans}.ts`: solo leen y validan la petición, llaman al servicio y arman la respuesta y la cookie de sesión.
  - `repositories/selects.ts`: proyecciones compartidas (`publicUserSelect`, `projectSummarySelect`, `planSummarySelect`), antes en `lib/access.ts`.
- **Cambio observable:** la validación del cuerpo ahora ocurre antes de comprobar la propiedad del recurso. Si una petición trae un cuerpo inválido **y** apunta a un recurso ajeno, responde `400` en vez de `404`. No revela la existencia del recurso y el contrato para peticiones bien formadas no cambia.
- **Verificación:**
  - `pnpm --filter api typecheck` y `pnpm --filter api build` sin errores; `pnpm test` 20/20.
  - Guion de integración contra **Azure MySQL** real: **33/33 comprobaciones pasan** (autenticación, CRUD, aislamiento entre usuarios, borrado en cascada y logout).
  - Limpieza posterior: 2 usuarios de prueba eliminados; queda 1 usuario (cuenta demo) y 1 proyecto, 0 planos.
  - Las rutas ya no importan `prisma` ni el cliente de base de datos.

## 13-11-2026 — Contrato de la API en `docs/api.md` y regla de actualización del repositorio

- **Decisión:** documentar el contrato de la API en un archivo propio, `docs/api.md`, en lugar de mantener la tabla de endpoints dentro del `README.md`, y exigir `pnpm --filter api build` antes de `pnpm dev:api`.
- **Motivo:**
  - El `README.md` reescrito durante la reorganización de la documentación remitía a `docs/api.md`, que no existía, y había eliminado el paso de compilación. `func start` carga las funciones desde `apps/api/dist` (campo `main` de `apps/api/package.json`), que no se versiona: sin ese paso no hay funciones que registrar en un clon limpio.
  - La tabla de 14 endpoints, los códigos de estado, las validaciones y el manejo de sesión ya estaban implementados y verificados, pero dispersos entre el README y la bitácora. Concentrarlos en un contrato único evita que la documentación vuelva a contradecir el código.
- **Aplicación:**
  - Nuevo `docs/api.md` con URL base, sesión (JWT en cookie `HttpOnly`), formato de errores, validaciones, tabla de endpoints de autenticación/proyectos/planos, ejemplo completo en PowerShell y limitaciones conocidas.
  - `README.md`: se restaura el paso de compilación, se enlaza `docs/api.md` y se retira de la lista de pendientes la tabla de la API.
  - `docs/instalacion-portatil.md`: se agrega el build a la sección 7.3 y se documenta el modo `iniciar-app.bat api`.
  - Se corrigen las referencias rotas a `db/README.md` (renombrado a `db/README-DB.md` por el compañero) en la bitácora y en el registro de uso de IA.
- **Regla de trabajo:** para incorporar cambios del repositorio remoto se usa `git fetch` + `git merge --ff-only` o rebase, nunca copiar la carpeta descargada encima del proyecto. Copiar archivos pisa el trabajo local no commiteado y deja el árbol sin commitear, como ocurrió el 12-11-2026.
- **Verificación:** las afirmaciones sobre el paso de compilación se derivan de `apps/api/package.json` (`main: dist/functions/*.js`) y del `.gitignore` (`dist/`); no se repitió el arranque de la API en esta sesión. Los enlaces y nombres de archivo se comprobaron con búsqueda en el repositorio. No se ejecutaron pruebas de código porque los cambios son solo de documentación.

## 12-11-2026 — Reorientación comercial inmobiliaria (Home Staging Virtual) y acotamiento de alcance

- **Decisión:** reenfocar la propuesta de valor de **Floorplan Studio** hacia el sector inmobiliario (recorridos 3D remotos y amoblado virtual para compradores a distancia), acotando el alcance inmediato de desarrollo para no alterar el modelo de datos compartido (`@floorplan/shared`) ni el esquema Prisma/MySQL antes de la entrega.
- **Alternativas evaluadas:**
  - *Construir un segundo piso vertical real en 3D:* descartado para esta iteración porque exige modificar las entidades geométricas compartidas, resolver losas de entrepiso, vanos de escalera y navegación vertical en Three.js, con alto riesgo de romper el contrato con el backend en desarrollo.
  - *Reconstrucción automática de planos 2D/CAD mediante COCO-SSD:* descartado por inviabilidad técnica; COCO-SSD está entrenado para perspectiva cotidiana y no detecta muros, aberturas, escalas métricas ni simbología arquitectónica en vista de planta.
  - *Eliminar la edición manual de muros:* descartado para conservar la flexibilidad ante tabiques interiores y terrazas, optando por envolverla con plantillas predefinidas y trazado asistido.
- **Motivo:** asegurar la estabilidad del núcleo geométrico y la compatibilidad con la capa de persistencia en MySQL (a cargo de FSUni), maximizando el valor demostrable para inmobiliarias mediante funcionalidades realizables en el cliente web.
- **Resultado (Alcance definido para implementación y hoja de ruta):**
  - **Plantillas inmobiliarias:** incorporación de tipologías residenciales prearmadas (*Depto Estudio* y *Depto 2D + 2B*) junto al *Hogar genérico*, permitiendo gestionar múltiples niveles como planos independientes dentro del gestor de proyectos existente.
  - **Modo Calco en canvas 2D:** diseño de una capa transitoria en Konva para cargar imágenes de planos CAD o folletos comerciales como fondo semitransparente calibrable en metros, facilitando el trazado rápido con `Generar pared [W]` sin serializar imágenes pesadas en `localStorage`.
  - **Modo Presentación en 3D y pulido de UI:** habilitación de vista limpia sin paneles laterales para recorridos de clientes, corrección de solapamiento del botón colapsador sobre el encabezado `RESUMEN`, separación visual entre herramientas de modo (`Q`/`W`) y acciones instantáneas (`E`), y clarificación del alcance de reconocimiento IA en el inspector de muebles.
  - **Hoja de ruta futura:** se documenta para etapas posteriores la arquitectura multi-planta real (`levels[]`), la extracción de planos CAD desde el backend mediante modelos multimodales de visión (Vision LLM) con salida JSON estructurada y los enlaces compartibles de solo lectura.
- **Verificación:** revisión de arquitectura y definición documental del prompt maestro de implementación; los cambios de código asociados quedan pendientes de ejecución y validación con `pnpm test`, `pnpm typecheck` y `pnpm --filter web build`.

## 12-11-2026 — API de autenticación y CRUD de proyectos y planos

- **Decisión:** implementar la API del Hito 2 sobre Azure Functions v4 con Prisma, usando **JWT firmado (HS256) en cookie `httpOnly`** para la sesión y **bcryptjs** para el hash de contraseñas. Todos los recursos se filtran por el usuario de la sesión y un recurso ajeno responde `404`.
- **Motivo:** la cookie `httpOnly` impide que JavaScript lea el token (mitiga XSS) y `SameSite=Lax` reduce el riesgo de CSRF en peticiones cruzadas. Se descartó guardar el token en `localStorage` por exposición a XSS y se descartó una tabla de sesiones por el costo de tiempo frente al plazo del hito; queda como mejora futura si se requiere revocación inmediata.
- **Aplicación:**
  - **Dependencias:** `jose` (firma/verificación JWT) y `bcryptjs` (hash con 12 rondas) en `apps/api`.
  - **Capa compartida en `apps/api/src/lib`:** `prisma.ts` (instancia única por proceso), `errors.ts` (`HttpError`), `http.ts` (respuestas JSON, lectura de cuerpo con límite de 1 MB, envoltorio de errores), `validation.ts` (email, contraseña de 8–72 caracteres, nombre y JSON del plano), `session.ts` (hash, firma, lectura de cookie, expiración de 7 días) y `access.ts` (consultas de proyecto/plano restringidas al propietario).
  - **Rutas en `apps/api/src/functions`:** `auth.ts` (`register`, `login`, `logout`, `me`), `projects.ts` (listar, crear, obtener, renombrar, eliminar) y `plans.ts` (listar y crear por proyecto; obtener, actualizar y eliminar por plano). Todas cuelgan de `/api/v1/*`.
  - **Compilación:** `apps/api/tsconfig.json` ahora emite a `dist/` y `package.json` declara `"main": "dist/functions/*.js"`, requisito del modelo de programación v4 para cargar las funciones. `pnpm --filter api build` compila; `pnpm dev:api` ejecuta.
  - **Ejecución local sin permisos de administrador:** `iniciar-app.bat api` compila y arranca la API usando Azure Functions Core Tools instaladas en `tools/func` (ignorado por Git); el modo está documentado en el propio lanzador.
  - **Configuración:** `SESSION_SECRET` (mínimo 32 caracteres) se agrega a `apps/api/local.settings.json.example`; los valores reales se guardan solo en `apps/api/.env` y `apps/api/local.settings.json`, ambos ignorados por Git. La cookie lleva `Secure` cuando `WEBSITE_SITE_NAME` está definido (Azure) o `NODE_ENV=production`.
  - **Documentación:** README (tabla de rutas y pasos de ejecución) y `db/README-DB.md` (estado de verificación) actualizados.
- **Verificación:**
  - *Pruebas de integración contra Azure MySQL, con la API en ejecución:* 33 comprobaciones, **33 exitosas**. Cubren health check, 401 sin sesión, registro (201, sin `passwordHash` en la respuesta, cookie `HttpOnly`), login correcto e incorrecto (401), email duplicado (409), validaciones (400), CRUD de proyectos y planos con persistencia del JSON, conteo de planos, aislamiento entre dos usuarios (404 al leer, renombrar, crear o borrar recursos ajenos), borrado en cascada del plano al eliminar el proyecto y logout con `me` posterior en 401.
  - *Ejecutada por la herramienta:* `pnpm -r typecheck` sin errores en los 4 paquetes, `pnpm test` con 14/14 pruebas del paquete compartido y `pnpm --filter api build` generando `dist/functions/*.js`.
  - *Limpieza:* los dos usuarios y sus proyectos/planes de prueba se eliminaron; la base quedó con 0 filas en `user`, `project` y `plan`.
- **Limitaciones:**
  - No hay límite de intentos de login ni bloqueo por fuerza bruta, ni recuperación de contraseña.
  - El token no se puede revocar antes de expirar (logout borra la cookie, pero un token copiado seguiría siendo válido hasta 7 días).
  - No se configuró CORS: el cliente web aún no consume la API y sigue con persistencia en `localStorage`.
  - La protección CSRF se apoya solo en `SameSite=Lax`; si la web y la API quedan en dominios distintos habrá que definir `SameSite=None; Secure` y una política CORS explícita.
  - Las pruebas son un guion de integración manual ejecutado una vez, no una suite automatizada en el repositorio.

## 12-11-2026 — Servidor MySQL en Azure y migración aplicada

- **Decisión:** desplegar la base de datos del Hito 2 en **Azure Database for MySQL Flexible Server** (beneficio Azure for Students) y aplicar la migración de Prisma contra ese servidor con `prisma migrate deploy`.
- **Configuración del servidor:**
  - Nombre `floorplan-dev-fsuni`, región Chile Central, MySQL **8.4**, grupo de recursos `rg-floorplan-dev`.
  - Nivel **Burstable B1ms** (1 vCore, 2 GiB de RAM), 20 GiB con crecimiento automático, alta disponibilidad y redundancia geográfica deshabilitadas, retención de respaldo de 7 días.
  - **Acceso público** con reglas de firewall acotadas y TLS 1.2 obligatorio; se mantiene deshabilitado el acceso desde servicios de Azure.
  - `lower_case_table_names = 1`: en Azure MySQL 8.0+ solo se admiten los valores `1` y `2`, y el parámetro solo se puede fijar al crear el servidor. Se eligió el valor por defecto de Azure.
- **Aplicación:**
  - Base `floorplan` creada desde DataGrip con `CHARACTER SET utf8mb4` y `COLLATE utf8mb4_unicode_ci`.
  - `apps/api/.env` (ignorado por git) con `DATABASE_URL` hacia el servidor y `sslaccept=strict`.
  - `pnpm db:migrate` (que ejecuta `prisma migrate deploy`) y `pnpm db:generate` ejecutados desde el equipo de desarrollo.
- **Verificación (ejecutada contra el servidor real):**
  - `prisma migrate deploy` aplicó la migración `20261110120000_init_users_projects`.
  - Consulta a `information_schema` mediante Prisma Client: existen las tablas `user`, `project`, `plan` y `_prisma_migrations`; las llaves foráneas `Project_userId_fkey` y `Plan_projectId_fkey` están activas; las tres tablas tienen 0 filas.
  - `SHOW VARIABLES LIKE 'lower_case_table_names'` devuelve `1`.
  - Prisma Client 6.19.3 ejecutó `SELECT 1` correctamente (16–355 ms) y la migración quedó registrada con fecha `2026-11-12T13:15:49Z`.
  - Conectividad: 20/20 conexiones TCP al puerto 3306 y 3/3 ejecuciones de `prisma db execute` exitosas con las reglas de firewall definitivas.
- **Consecuencias y limitaciones:**
  - Por `lower_case_table_names = 1`, MySQL almacena `User`, `Project` y `Plan` como `user`, `project` y `plan`. Las consultas de Prisma siguen funcionando porque la comparación es insensible a mayúsculas. Si un futuro `prisma migrate dev` reporta *drift* de esquema, se resolverá agregando `@@map` en minúsculas al modelo (cambio pendiente y a coordinar con el autor del esquema).
  - El firewall se restringió a los rangos del proveedor de Internet del desarrollador (`191.125.0.0/16` y `186.189.97.0/24`) porque su IP pública rota entre varias direcciones; con una sola IP la conexión fallaba de forma intermitente. Es una concesión **exclusiva de desarrollo**: antes de producción debe reemplazarse por red virtual/*private endpoint* o por IPs fijas.
  - El plan Azure for Students no mostró la etiqueta de evaluación gratuita para MySQL en Chile Central, por lo que el servidor consume el crédito de la suscripción. Se recomienda detenerlo cuando no se use.
  - La contraseña del administrador se guarda solo en el archivo `.env` local; no se registra en el repositorio, en la documentación ni en el chat.
- **Pendiente en ese momento:** autenticación, CRUD de proyectos y planos, y pruebas de aislamiento entre usuarios (completados el mismo día; véase la entrada de la API).

## 10-11-2026 — Optimización de UI/UX, cotas dinámicas 2D y accesibilidad

- **Decisión:** refactorizar la arquitectura de interfaz en `apps/web` para maximizar el área de trabajo útil del canvas (2D/3D), eliminar pantallas inconclusas y adaptar la UI a estándares de accesibilidad visual (daltonismo) e ingeniería de usabilidad.
- **Motivo:**
  - Los paneles laterales fijos consumían un 40 % del área de pantalla.
  - La sección de tutorial redirigía a un estado incompleto («Próximamente»).
  - Los atajos de teclado presentaban ligeras colisiones (`W` para muros en 2D vs. selección en 3D).
  - La identificación de elementos y colores dependía exclusivamente de códigos `#HEX` y puntos de color planos, sin alternativas no cromáticas ni cotas lineales directas sobre el plano.
- **Resultado:**
  - **Layout y espacio de trabajo:** creación de `EditorLayout.tsx` con paneles laterales colapsables (`<` / `>`) que liberan más del 80 % del canvas, y consolidación de avisos y tooltips en una única barra de estado discreta en el borde inferior.
  - **Cotas y geometría en 2D:** renderizado dinámico de cotas (longitudes en metros) directamente sobre los muros trazados, seleccionados o en ajuste en `Canvas2D.tsx`, calculadas a partir de las coordenadas reales del modelo en metros y transformadas según la escala/offset de Konva.
  - **Accesibilidad (daltonismo) y bloqueos:**
    - Los puntos de color del panel de capas se reemplazaron por iconos vectoriales distintivos (`Muros`, `Mobiliario`, `Aberturas`).
    - Se aplicó un patrón de trama geométrica para diferenciar las superficies de suelo sin depender solo del tono.
    - Se agregaron bordes punteados para elementos bloqueados y bordes más gruesos para selecciones activas.
  - **Guía integrada y atajos:**
    - Se eliminó `/tutorial` como página independiente: ahora es un modal interactivo (`OnboardingModal.tsx`) que se despliega sobre el editor, y la ruta `/tutorial` redirige automáticamente a él.
    - Se unificaron los atajos `Q` (Seleccionar), `W` (Pared) y `E` (Bloqueo), y se desactivan cuando el foco está en inputs de texto.
- **Verificación:** `pnpm typecheck` y `pnpm --filter web build` se ejecutaron con éxito. Inspección visual en navegador (`127.0.0.1:5173`) confirmando el comportamiento responsivo, la eliminación del ruido visual de overlays y la integridad de la sincronización 2D/3D en `ProjectContext`.

## 10-11-2026 — Esquema inicial de usuarios, proyectos y planes en MySQL

- **Decisión:** definir el modelo relacional del Hito 2 en MySQL con Prisma: `User` (email único y hash de contraseña), `Project` (propietario `userId` con borrado en cascada) y `Plan` (contenido JSON con borrado en cascada desde el proyecto).
- **Aplicación:**
  - **Artefactos:** `apps/api/prisma/schema.prisma`, migración `20261110120000_init_users_projects`, `migration_lock.toml` y `db/init.sql` para ejecutar el DDL desde DataGrip. Se agregan los comandos `db:migrate`, `db:migrate:dev`, `db:studio` y `prisma:validate`.
  - **Aislamiento entre usuarios:** el esquema por sí solo no impide accesos indebidos; la capa de servicios debe filtrar siempre por el `userId` de la sesión y responder `404` ante recursos ajenos. Las relaciones con `ON DELETE CASCADE` evitan proyectos y planes huérfanos.
  - **DataGrip:** es el cliente para conectarse, ejecutar el DDL e inspeccionar las tablas; no es el servidor ni el proveedor de hosting.
- **Verificación:** `prisma validate` y `prisma migrate diff` se ejecutaron correctamente con Prisma 6.19.3. La migración no se aplicó a un servidor real porque aún no hay una instancia MySQL disponible.
- **Pendiente:** elección del servidor MySQL, conexión de la API, CRUD y pruebas de aislamiento.

## 10-11-2026 — Cambio de PostgreSQL a MySQL y uso de DataGrip

- **Decisión:** para el Hito 2, el equipo decide usar MySQL con Prisma ORM y DataGrip como cliente gráfico de administración. Se cambia el proveedor del esquema Prisma a `mysql`; DataGrip no es un servidor ni determina el proveedor de base de datos.
- **Motivo:** FSUni ya tiene experiencia con MySQL y se enfocará en la capa de datos.
  - **Trazabilidad:** la propuesta comercial del Hito 1 especificaba PostgreSQL en Azure Database for PostgreSQL. Esta razón debe reflejarse en los documentos del Hito 2 y en su tabla de trazabilidad.
- **Aplicación:** `DATABASE_URL` debe apuntar a MySQL mediante variables de entorno. Los valores de `.env.example` y `local.settings.json.example` son marcadores ficticios; no deben incluirse credenciales reales en el repositorio.
- **Verificación:** el esquema Prisma y los ejemplos de configuración se actualizaron para MySQL; `pnpm db:generate` generó correctamente Prisma Client 6.19.3. No se conectó a un servidor MySQL.
- **Alcance y limitaciones:** cambiar el proveedor Prisma no equivale a disponer de persistencia funcional. La instancia MySQL, la conexión desde la API, las migraciones versionadas en `/db` y las operaciones de lectura/escritura siguen pendientes. La aplicación de migraciones y la verificación de persistencia real también. El cliente web conserva su persistencia local en `localStorage`.
- **Pendiente:** selección del proveedor/servidor MySQL.

## 10-11-2026 — Actualización de documentación base (README y Prompt Maestro) para alineación con Hito 2

- **Decisión:** utilizar asistencia de IA (GitHub Copilot/LLM) para sintetizar y reescribir desde cero el `README.md` y el `prompt-app-planos-3d.md`, tomando como única fuente de verdad los archivos `bitacora-decisiones.md` y `usoia.md` ya existentes.
- **Alternativas evaluadas:**
  1. Reescritura manual completa (alto riesgo de omitir decisiones técnicas previas o detalles de configuración).
  2. Mantener los archivos obsoletos (incumplimiento del Anexo B y pérdida de contexto para la IA en futuras sesiones).
  3. Síntesis asistida por IA basada en los logs existentes (**elegida**).
- **Motivo:** los archivos originales tenían más de un mes de antigüedad. No reflejaban la realidad del desarrollo individual (sin equipo), el cambio de enfoque hacia el backend (Hito 2) ni el stack tecnológico consolidado. Era crucial tener un «Prompt Maestro» actualizado para evitar que la IA alucine características descartadas en las próximas sesiones de codificación del API.
- **Resultado:** se generaron versiones actualizadas y coherentes de ambos archivos. El README ahora especifica la estructura de carpetas, el stack y las instrucciones para levantar el proyecto en una máquina limpia. El prompt maestro captura las reglas de oro del dominio (p. ej., `ProjectContext` como fuente de verdad, conversión de coordenadas) y las restricciones de arquitectura.
- **Verificación:** revisión visual y validación cruzada por parte del desarrollador (Narulian) de que toda la información extraída de la bitácora es precisa, que no se inventaron funcionalidades y que el formato del README cumple estrictamente con los requisitos del Anexo B del reglamento INGT1003.
  - **Limitaciones:** la verificación es puramente documental. No se ejecutó un build del proyecto como consecuencia directa de este cambio, ya que solo se modificaron archivos de texto/markdown. Se asume que las instrucciones de build del nuevo README son las mismas que ya funcionaban.

---

## 09-11-2026 — Soporte multi-proyecto (lista de proyectos guardados)

- **Decisión:** pasar de un único proyecto guardado (`floorplan.autosave.v1`) a una lista de proyectos (`floorplan.projects.v2` con `currentId`), con migración automática del formato anterior. Home muestra la lista de proyectos (nombre, fecha, Abrir, Eliminar) y un botón «Nuevo proyecto»; los editores incluyen botones «Renombrar» y «Nuevo».
- **Motivo:** el cliente puede tener más de un proyecto guardado; el autosave de un solo proyecto sobrescribía el trabajo anterior y no permitía gestionar varios planos.
- **Resultado:** `projectStorage.ts` reescrito con `listProjects`, `upsertProject`, `deleteProject`, `renameProject`, `openProject`, `newProject`. `ProjectContext` gestiona `currentProjectId` y la lista. Home integrado con el diseño existente (sin banner flotante). El autosave actualiza el proyecto actual en la lista y solo crea una entrada nueva cuando hay cambios (evita acumular proyectos vacíos).
- **Alcance y limitaciones:** los nombres por defecto son «Proyecto nuevo» y se renombran con `window.prompt`. No hay búsqueda ni filtrado de proyectos. La migración se ejecuta una sola vez al primer acceso.

## 09-11-2026 — Autosave para canvas en blanco y hogar genérico + banner de restauración

- **Decisión:** hacer explícito en la UI que el autosave restaura el último proyecto guardado al abrir la app, con un banner en Home («Se restauró tu último proyecto guardado») y botones «Continuar editando» / «Nuevo proyecto». Además, un botón «Nuevo» en ambos editores que borra el guardado y crea un proyecto vacío (con confirmación si hay cambios sin guardar).
- **Motivo:** el autosave es genérico (reacciona a cambios de `floorPlan`, que es lo que producen `initializeBlankCanvas` y `loadGenericHome`), pero al restaurar automáticamente el guardado previo no quedaba claro cómo empezar de cero ni que ambos flujos (canvas en blanco y hogar genérico) también se guardan.
- **Resultado:** `hasSavedProject` y `newProject` expuestos en el contexto; `HomeScreen` muestra el banner cuando existe guardado; ambos editores tienen botón «Nuevo».

## 09-11-2026 — Corrección del autosave (flush al cerrar, guardado manual y errores visibles)

- **Decisión:** acortar el debounce de 900 ms a 500 ms, guardar de forma síncrona al cerrar u ocultar la pestaña (`beforeunload`, `pagehide`, `visibilitychange`), exponer `saveNow` para un guardado manual inmediato y mostrar `saveError` en el sidebar en vez de fallar en silencio.
- **Motivo:** el guardado solo ocurría tras 900 ms de inactividad, por lo que cerrar la pestaña antes de ese tiempo perdía el último cambio. Además, los errores de cuota de `localStorage` (fotos grandes en data URL) no se notificaban.
- **Resultado:** el botón «Guardar ahora» en ambos editores (2D y 3D) fuerza el guardado inmediato; el sidebar muestra «Error al guardar: …» si falla. El indicador «Autoguardado HH:MM» se actualiza tras cada guardado exitoso.

## 09-11-2026 — Autosave local del proyecto (localStorage)

- **Decisión:** persistir automáticamente el `FloorPlan` actual en `localStorage` (clave `floorplan.autosave.v1`, con versión de esquema) con debounce de 900 ms, restaurándolo al montar `ProjectProvider`. Se expone `lastSavedAt`, `isSaving` y `clearAutosave` en el contexto, y el indicador del sidebar muestra «Guardando…» / «Autoguardado HH:MM» / el estado manual anterior.
- **Alternativas evaluadas:**
  - Guardar solo al pulsar «Guardar» (descartada: el botón ya solo marcaba `hasUnsavedChanges` y el dato se perdía al cerrar la pestaña).
  - Persistir en backend (descartada por ahora: el backend es solo un esqueleto, Hito 2).
  - IndexedDB (descartada para el MVP por complejidad; se deja como mejora futura si las fotos en data URL superan el límite de 5 MB de `localStorage`).
- **Motivo:** el prototipo perdía todo el trabajo al recargar o cerrar la pestaña, lo que contradecía la promesa del producto y dificultaba las pruebas con usuarios. El autosave no depende del backend y funciona sin conexión.
- **Resultado:** nuevo módulo `apps/web/src/lib/projectStorage.ts` con `saveProjectToStorage`, `loadProjectFromStorage`, `getSavedProjectTimestamp`, `clearProjectStorage` y `hasSavedProject`. `ProjectContext` carga el proyecto guardado al iniciar y programa el guardado con debounce. Indicador actualizado en `Editor2DScreen` y `Editor3DScreen`.
- **Alcance y limitaciones:**
  - El historial (deshacer/rehacer) no se persiste, solo el plano actual.
  - Las fotos grandes en data URL pueden superar el límite de `localStorage`; en ese caso se registra una advertencia en consola y no se rompe la app.
  - `clearAutosave` queda expuesto para borrar el guardado (pendiente de exponer en la UI).
  - No se verificó en navegador en esta máquina por falta de Node en el PATH.

## 09-11-2026 — Fuente de verdad e historial compartidos entre editores 2D y 3D (Fase 4)

- **Decisión:** mantener el plano, el historial y el estado de guardado en `ProjectContext`; las pantallas 2D y 3D consumen y actualizan ese estado. Las operaciones puras de mobiliario se extraen a `packages/shared` y se cubren con Vitest.
- **Alternativas evaluadas:** duplicar el plano en cada pantalla; conservar el estado local y sincronizar al navegar; centralizar el estado compartido en el contexto. Se eligió el contexto, que ya se encuentra por encima de las rutas, para evitar copias divergentes y pérdida de cambios al cambiar de vista.
- **Motivo:** asegurar que la posición y las propiedades del plano sobrevivan a la navegación, y que las operaciones que modifican el plano participen del historial y marquen cambios sin guardar.
- **Resultado:** las altas detectadas desde foto, las ediciones de muebles y la altura de muros usan el historial compartido; los movimientos conservan una instantánea por gesto; las capas 2D separan rellenos, muebles y muros; colores, bloqueos y altura de muros viven en el plano compartido.
- **Verificación:**
  - `pnpm --filter @floorplan/shared test` (14 pruebas), `pnpm -r typecheck` (shared, mobile, api y web) y `pnpm --filter web build` pasaron. El build muestra la advertencia existente de chunks mayores a 500 kB.
  - En el navegador se comprobó: movimiento de un mueble de 2D a 3D y de 3D a 2D; deshacer/rehacer esos movimientos desde la otra vista; selección por clic en 2D sin mover el mueble; cambio de color de un mueble en 3D reflejado en su icono 2D; persistencia de la altura de muro al alternar vistas; y diez navegaciones alternadas sin errores de consola.
  - **Limitaciones:** no se probaron en navegador todas las operaciones de muros, colores de paredes/suelos, estandarización, bloqueos ni reconocimiento por foto; no se afirma que esos casos queden verificados manualmente. No se verificó la secuencia completa de aceptación D1–D10.

## 09-11-2026 — Reconocimiento por foto delimitado por habitación y selección flexible de color

- **Decisión:** mover la acción de detección por foto de la pantalla general de inicio al panel de detalle de cada habitación (`RoomDetailPanel`), ajustando la regla de puntuación de color a un rango de 1 a 3 puntos con auto-avance de objetivo (pared → suelo).
- **Motivo:** evitar que los muebles detectados se posicionen en recintos incorrectos y permitir que el usuario aplique paletas de color a la pared o al suelo sin estar obligado a marcar 3 puntos ni a haber detectado muebles en la imagen.
- **Resultado:** los muebles nuevos se validan contra el contorno real de la habitación receptora. Si no hay espacio suficiente, se notifica en el modal sin crear el objeto. La selección de color calcula el promedio de los puntos marcados (1 a 3) e ignora objetivos sin puntos.

## 09-11-2026 — Historial de deshacer/rehacer unificado para 2D/3D con soporte de colores y bloqueos

- **Decisión:** mover la gestión de historial del estado local de `Editor2DScreen.tsx` al contexto compartido (`ProjectContext.tsx` y `useFloorPlanHistory.ts`), expandiendo las acciones registrables a modificaciones de color, acciones de estandarización y estados de bloqueo de muebles, paredes y suelos.
- **Motivo:** anteriormente, los cambios realizados en el visor 3D o las ediciones de color y bloqueo no quedaban registrados en la pila de deshacer, perdiéndose la capacidad de revertir cambios al alternar de vista.
- **Resultado:** deshacer/rehacer funciona de manera transparente tanto en 2D como en 3D. Cualquier modificación posterior a un deshacer invalida correctamente la pila de rehacer.

## 09-11-2026 — Estandarización independiente de colores de paredes y suelos

- **Decisión:** separar la función de estandarización global en dos acciones independientes: **Estandarizar paredes** y **Estandarizar suelos**, excluyendo explícitamente a los muebles de esta operación.
- **Motivo:** mantener la coherencia estética de las superficies arquitectónicas sin sobrescribir los colores personalizados de los elementos mobiliarios del proyecto.
- **Resultado:** cada botón propaga únicamente el color seleccionado hacia los muros o suelos del plano que no se encuentren en estado bloqueado.

## 09-11-2026 — Bloqueo de color en paredes y suelos sin representación visual en 3D

- **Decisión:** permitir el bloqueo de edición de color en paredes y suelos usando el atajo `E`, manteniendo la vista 3D libre de mallas o sprites de candados para estas superficies.
- **Motivo:** proteger las superficies de cambios accidentales durante estandarizaciones masivas sin recargar visualmente la renderización tridimensional del piso.

---

## 05-11-2026 — Corrección de la transformación de coordenadas y límites de arrastre en el editor 2D

- **Decisión:** rehacer la función `dragBoundFunc` en `Canvas2D.tsx` para realizar la conversión estricta de coordenadas de escenario (píxeles de Konva con offset y escala) a coordenadas de mundo (metros del plano).
- **Motivo:** al hacer clic sobre los muebles en 2D, se calculaban límites en metros directamente sobre valores en píxeles. Esto provocaba que los muebles salieran «teletransportados» fuera de las habitaciones y descolocaran la vista 3D.
- **Aplicación:** se implementó una distancia mínima de arrastre (`dragDistance: 4`) para distinguir la selección simple por clic de la acción de mover. La posición `x`, `z` del 3D se usa estrictamente como el centro del mueble en 2D.

## 05-11-2026 — Reemplazo de etiquetas DOM de Drei por texto 3D procedural

- **Decisión:** reemplazar el componente `<Html>` de `@react-three/drei` en `RoomLabel3D.tsx` por geometrías de texto 3D nativas dentro del canvas WebGL.
- **Motivo:** la inyección de nodos DOM fuera del ciclo de vida de React por parte de `<Html>` generaba excepciones `NotFoundError: removeChild` y advertencias de desmontaje síncrono al alternar repetidamente entre las rutas `/editor-2d` y `/editor-3d`.
- **Resultado:** se eliminaron en un 100 % los errores de desmontaje en la consola de React durante la navegación, manteniendo visibles las etiquetas de habitación sobre la escena 3D.

## 05-11-2026 — Simplificación del flujo de inicio («Hogar genérico»)

- **Decisión:** la pantalla Empezar consolida sus puntos de partida en dos opciones: **Canvas en blanco** y **Hogar genérico** (4 habitaciones: Habitación, Baño, Living, Cocina). Reemplaza las opciones definidas el 16-10-2026 (generar a partir de una imagen o canvas en blanco).
- **Motivo:** evitar cuadros de diálogo innecesarios que advierten sobre la pérdida de datos al cargar el prototipo por primera vez.
- **Aplicación:** las alertas de confirmación ahora solo se despliegan si el estado `hasUnsavedChanges` está activado por modificaciones reales del usuario.

---

## 16-10-2026 — Refactor de la geometría del editor 2D a `packages/shared`

- **Decisión:** mover las funciones puras de geometría y edición de planos (área, snapping, división y fusión de recintos, unión de muros colineales) desde `Editor2DScreen.tsx` a `packages/shared/src/`, y extraer el historial deshacer/rehacer a `useFloorPlanHistory.ts`.
- **Alternativas evaluadas:** dejar todo en el componente; dividirlo en archivos dentro de `apps/web`. Se eligió `shared` porque son funciones sin dependencias de React que se pueden probar de forma aislada y que el backend podrá reutilizar para validar en el servidor.
- **Motivo:** `Editor2DScreen.tsx` tenía 856 líneas, por encima del límite de ~500 que se fijó para que cualquier parte del código sea explicable.
- **Resultado:** `Editor2DScreen.tsx` pasó a 325 líneas. Se agregaron 10 tests con Vitest para las funciones movidas. El comportamiento no cambió en la prueba manual del editor (dibujar, dividir recintos, borrar un muro compartido, deshacer).
- **Alcance y limitaciones:** `sameOutline` solo reconoce contornos con el mismo orden cíclico, no el inverso. `addRoom` lo usa para detectar duplicados, así que un contorno idéntico con orientación inversa podría añadirse otra vez. Queda documentado y sin corregir.
- **Verificación:**
  - `pnpm --filter @floorplan/shared test` (10/10)
  - `pnpm -r typecheck`
  - `pnpm --filter web build`
  - `pnpm audit` (sin vulnerabilidades conocidas)

## 16-10-2026 — Nuevo inicio: Tutorial / Empezar y canvas en blanco

- **Decisión:** la ruta `/` pasa a ser una pantalla con dos opciones, Tutorial y Empezar. Empezar ofrece generar a partir de una imagen o abrir un canvas en blanco. El Tutorial es una página provisoria hasta que la app esté terminada. Antes de reemplazar un plano con contenido se pide confirmación. Las opciones de Empezar fueron reemplazadas el 05-11-2026 (Canvas en blanco y Hogar genérico).
- **Alternativas evaluadas:** mantener la pantalla anterior (foto o plano de ejemplo); quitar el plano de ejemplo. Se conservó como enlace secundario porque el Hito 1 exige un prototipo navegable con datos de ejemplo.
- **Motivo:** dar un punto de partida claro al usuario nuevo y permitir crear un plano desde cero, no solo editar el de ejemplo.
- **Resultado:** probado en el navegador:
  - Tutorial.
  - Flujo de imagen hasta `/editor-3d`.
  - Canvas en blanco (cuatro muros de 4 × 3 m, 1 habitación y 12,00 m²).
  - Plano de ejemplo (4 habitaciones, 48,00 m²).
  - Confirmación antes de reemplazar un plano.
  - `/editor-3d` carga con un plano vacío.
- **Alcance y limitaciones:**
  - La vista 2D se reencuadra (80 → 110 px/m) al cerrar la primera habitación.
  - Aparece un error de consola de React (desmontar una raíz durante el renderizado) al terminar el flujo de imagen, pendiente de investigar.
  - La detección de muebles se probó además manualmente con una foto real y identificó bien los muebles.

---

## 08-10-2026 — Validación de arrastre de muros, muebles y etiquetas

- **Decisión:** cerrar la corrección del editor 2D/3D con validación real en navegador, para que el arrastre de muros, el arrastre de muebles y la clasificación de recintos respondan de forma consistente en la misma sesión.
- **Aplicación:**
  - Se mantiene el flujo de arrastre de muros en 2D con validación de superficie y bloqueo. Cada arrastre de muro guarda un snapshot al inicio y agrega una sola entrada al historial al soltarlo, para que deshacer/rehacer revierta el movimiento completo.
  - El movimiento del mueble en 2D se refleja en 3D usando el mismo `moveFurniture` del contexto.
  - El editor 3D ofrece un toggle para mostrar u ocultar nombres de habitación.
- **Motivo:** la verificación manual en navegador garantiza que la geometría, la sincronización entre pantallas y la clasificación automática se validen con casos reales (baño con ducha + inodoro y dormitorio con cama).

---

## 06-10-2026 — Muestreo manual de colores en fotos

- **Decisión:** antes de detectar muebles, permitir marcar de dos a tres puntos de pared y de suelo sobre la foto. Se calcula el color promedio de pequeñas regiones alrededor de esos puntos.
- **Aplicación:** los colores confirmados se guardan en la habitación y se usan en los materiales de suelo y muros de la vista 3D. Los muros compartidos usan el color de la primera habitación asociada que tenga un color personalizado.
- **Motivo:** COCO-SSD reconoce objetos, no superficies arquitectónicas. El marcado manual evita atribuir colores por heurísticas visuales y mantiene la confirmación bajo control del usuario.

## 06-10-2026 — Inicio desde un plano de muestra o una foto

- **Decisión:** ofrecer desde el onboarding dos flujos de inicio: cargar el piso de ejemplo ya existente o crear una habitación vacía de 5 × 5 m para agregar muebles detectados en una foto.
- **Aplicación:** en el flujo de foto, la detección y revisión ocurren antes de navegar al editor 3D. Las imágenes se procesan en el dispositivo; no se afirma que la carga inicial del modelo no requiera conexión.
- **Motivo:** hacer accesible la detección desde el punto de entrada sin eliminar el recorrido con el piso completo ni confundir la detección 2D de objetos con reconstrucción espacial.

---

## 05-10-2026 — Consistencia del alcance y reglas de edición

- **Decisión:** mantener el plano de ejemplo como un piso completo con varios recintos y describir en el mapa del producto las capacidades actuales del editor 2D y 3D, en vez del alcance previo de una habitación única.
- **Aplicación:**
  - **Reglas de integridad espacial:** una pared bloqueada puede recibir un muro nuevo como unión, pero no puede ser fragmentada para formar esa conexión. Si al soltar un mueble este se superpone en planta con otro de su habitación, se restaura su posición anterior.
  - **Documentación de estado:** el video de demostración sigue pendiente de realización. El registro de uso de IA incluye la continuación del trabajo del Hito 1 y las verificaciones realmente efectuadas; Narulian debe revisar y poder explicar el material antes de entregarlo.

---

## 04-10-2026 — Prototipo de piso completo con habitaciones y edición de muros/muebles

- **Decisión:** reemplazar la única habitación de ejemplo por un piso de un nivel con living, cocina, dormitorio y baño. Se modelan los límites de cada habitación (`outline`) por separado de los muros físicos (`walls`). Cada muro se registra una sola vez y puede referenciar cero habitaciones si aún es un muro abierto, una si es exterior o dos si es compartido. El mobiliario se mantiene asociado a su habitación.
- **Alternativas evaluadas:** mantener un único polígono como fuente de geometría; duplicar un muro compartido dentro de cada habitación; fusionar las habitaciones automáticamente al borrar el muro común. Se eligió separar límite espacial y muro editable, evitando duplicados y conservando la forma y pertenencia de los recintos al eliminar un muro compartido.
- **Motivo:** el prototipo de una sola habitación no representaba la escala y las relaciones espaciales necesarias para validar un plano residencial. Un piso completo permite revisar la interacción entre habitaciones, los muros compartidos, el mobiliario y la vista 3D con datos representativos antes de conectar persistencia.
- **Aplicación:**
  - **Atajos y bloqueo:**
    - `Q` activa Seleccionar y `W` activa Generar pared.
    - `Enter` confirma el muro actual y vuelve automáticamente a Seleccionar; `Escape` descarta el trazo pendiente.
    - En Seleccionar, `E` alterna el bloqueo del muro o mueble seleccionado.
    - Los elementos bloqueados se representan con trazo discontinuo o icono de candado, y no se pueden mover ni eliminar hasta desbloquearlos.
    - Una pared bloqueada no se subdivide ni se fragmenta al dibujar un muro nuevo que se conecta a ella; la conexión y el nuevo muro sí se crean.
    - Los atajos se ignoran mientras el foco está en campos de texto.
  - **Continuidad y cámara:**
    - Los segmentos colineales consecutivos con ángulo dentro de una tolerancia de 4° se consolidan en una pared cuando su unión solo tiene dos segmentos incidentes. Se conserva la esquina cuando hay tres o más segmentos conectados.
    - Durante el arrastre de un mueble se desactivan los controles de cámara 3D hasta soltarlo.
    - Si el mueble termina superpuesto al volumen de otro mueble de la habitación, vuelve a su posición anterior.
- **Resultado:**
  - `packages/shared` define `FloorPlan`, `Room`, `Wall` y `FurnitureItem` junto con el piso de ejemplo.
  - El editor 2D selecciona y elimina muros.
  - El dibujo permite trazar muros abiertos, con ajuste a incrementos de 45° y snapping a esquinas o puntos de muros cercanos.
  - Un trazo abierto solo añade muros físicos; un recinto nuevo aparece al cerrar el trazo volviendo al punto inicial o al conectar ambos extremos con el límite de una habitación existente. En este último caso se divide el recinto anterior para conservar la superficie total sin solapamiento.
  - El editor 3D permite arrastrar muebles sobre XZ, limitando su centro a la caja delimitadora de la habitación. El clic simple conserva la selección de detalles y la cámara queda fija durante el arrastre.
  - Las modificaciones siguen actualizando el estado compartido de `ProjectContext`.
- **Decisión complementaria:**
  - Las habitaciones se pueden seleccionar y eliminar individualmente. Al borrar una habitación se quitan sus muebles y se limpian las referencias de sus muros; los segmentos que ya no pertenezcan a otra habitación se eliminan.
  - Deshacer una creación de recinto restaura el estado previo completo, retirando tanto la división como la habitación nueva y manteniendo correcto el contador.
  - Después de eliminar un muro se revisan todas las parejas de habitaciones adyacentes: las que ya no tienen ningún segmento físico en su límite común se fusionan, también si la división previa de otro recinto dejó contornos con vértices duplicados.
  - Si quedan varias fusiones posibles, se intenta primero conservar la habitación de mayor superficie y absorber en ella los recintos menores. Se unen sus contornos y muebles, se actualizan las referencias restantes y el contador baja; la operación también se puede deshacer.
- **Alcance y limitaciones:** «Guardar» sigue siendo el indicador local del prototipo; no hay persistencia remota.

---

## 01-10-2026 — Referencia normativa para altura de muros

- **Decisión:** usar 2,30 m como altura inicial de los muros del editor 3D y advertir, sin bloquear guardado ni edición, cuando la altura indicada sea menor.
- **Motivo:** ofrecer una referencia básica para recintos habitables sin presentar el prototipo como una herramienta de certificación legal; los requisitos pueden variar por el Plan Regulador Comunal.
- **Fuente:** Ordenanza General de Urbanismo y Construcciones (OGUC), referencia en modulor.cl/oguc.

---

## 29-09-2026 — Estructura inicial del monorepo

- **Decisión:** mantener pnpm y organizar web, API y móvil en `apps/`, con tipos comunes en `packages/shared/`.
- **Alternativas evaluadas:** repositorios separados por plataforma; npm como gestor de paquetes.
- **Motivo:** un único historial facilita la entrega académica y pnpm comparte dependencias sin cambiar el stack ya iniciado.
- **Resultado:** el prototipo inicial estaba dentro de una carpeta anidada. Se reubicaron `apps/`, `db/` y `docs/` a la raíz del repositorio de GitHub, preservando sus archivos.
- **Pendiente:** crear PostgreSQL en Azure y agregar los enlaces reales de documentos y demostración. *(El motor de base de datos cambió a MySQL el 10-11-2026.)*

## 29-09-2026 — Prototipo navegable de editores 2D y 3D

- **Decisión (navegación y estado):** usar `react-router-dom` para separar onboarding, editor 2D y editor 3D; compartir el plano y el mobiliario entre editores mediante React Context.
  - **Alternativas evaluadas:** mantener la demo 3D en el punto de entrada; duplicar el estado de ejemplo por pantalla. Se eligieron pantallas independientes y estado compartido en memoria para que los cambios del plano se reflejen en la vista 3D durante la sesión.
- **Decisión (editor 2D):** construir el lienzo con `react-konva` y ajustar cada segmento a incrementos de 45° (incluidos 0°, 45° y 90°). Cerrar el perímetro haciendo clic a menos de 0,25 m del primer vértice cuando hay al menos tres vértices.
  - **Motivo:** el ajuste da una dirección predecible a cada muro y el cierre por proximidad permite completar un contorno sin depender de un botón aparte. Las medidas de los segmentos y el área se calculan a partir de los vértices en metros.
- **Decisión (escena 3D):** conservar `react-three-fiber` y `drei`. Generar un tramo de muro por segmento del perímetro como caja de 2,5 m de alto y 0,14 m de espesor (alto parametrizable en el componente); ofrecer cámara orbital y controles en primera persona.
  - **Alternativas evaluadas:** añadir geometrías o activos externos para muebles en el prototipo. Se mantuvieron muebles de ejemplo como cajas para evitar activos adicionales y habilitar selección y edición de color, nota y foto.
- **Resultado:** se implementaron tres pantallas navegables, datos de ejemplo y visualización compartida 2D/3D. La compilación de producción y las comprobaciones funcionales en navegador finalizaron correctamente. Vite conserva una advertencia no bloqueante de tamaño del bundle 3D.
- **Alcance y limitaciones:** los datos viven en estado React durante la sesión; el botón Guardar solo actualiza el indicador de estado. No hay persistencia en backend ni almacenamiento permanente de imágenes en esta fase.
- **Herramientas:** los cambios de código de esta implementación se realizaron con GitHub Copilot en Visual Studio Code.

## 29-09-2026 — Revisión de seguridad de dependencias (Hito 1)

- **Contexto:** antes de avanzar al Hito 2 (backend real conectado a Postgres), se hizo una revisión de CVEs conocidos en las dependencias principales del stack, apoyada en cve.org, nvd.nist.gov y GitHub Security Advisories.
- **Hallazgos y acciones:**
  - **Vite (dev server):** CVE-2026-39363, CVE-2026-39364 y CVE-2026-39365. El WebSocket del servidor de desarrollo permitía leer archivos arbitrarios (incluido `.env`) saltándose `server.fs.deny`, sin necesitar autenticación. Corregido en Vite 6.4.2 / 7.3.2 / 8.0.5.
    - *Acción:* verificar la versión instalada con `pnpm ls vite --filter web` y actualizar si es anterior a esas versiones. El dev server nunca se expone fuera de localhost.
  - **Prisma:** el único CVE histórico relevante (CVE-2021-21414, inyección de comandos en `@prisma/sdk`) afectaba una función interna del CLI, no el uso normal del cliente, y está corregido desde 2021. Sin CVE abierto actualmente.
    - *Acción:* nunca usar `$queryRawUnsafe` con strings concatenados del usuario; usar siempre los métodos parametrizados de Prisma o `$queryRaw` con template literals.
  - **Cadena de suministro (supply chain):** el riesgo mayor no es un CVE puntual sino paquetes transitivos comprometidos o typosquatted, dado el volumen de dependencias del monorepo (`konva`, `three`, `@react-three/fiber`, `@react-three/drei`, etc.).
    - *Acción:* correr `pnpm audit` después de cada instalación nueva; Dependabot activado en GitHub (Settings → Security → Dependabot) para alertas automáticas.
  - **Azure Functions:** sin CVE de NVD asociado, pero hay riesgos de configuración a vigilar: `authLevel: "anonymous"` en endpoints que deberían requerir clave, CORS abierto con `*` en vez del dominio real, y secretos en `local.settings.json` (ya cubierto por `.gitignore` desde la Fase 0).
- **Decisión:** se documenta como checklist de seguridad recurrente, a revisar antes de cada hito. No es un cambio de stack, es una práctica que se incorpora al proceso.