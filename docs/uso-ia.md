# Registro de uso de IA

Este registro declara quÃ© herramientas de IA se usaron en el proyecto, para quÃ© y cÃ³mo se verificÃ³ lo producido. Se actualiza en cada sesiÃ³n de trabajo, no al final del semestre.

## Responsabilidad y criterio de verificaciÃ³n

- El estudiante (Narulian, Ãºnico integrante) define el alcance, decide quÃ© se acepta y es responsable de todo lo entregado. Debe poder explicar cualquier archivo del repositorio en la defensa.
- Ninguna salida de IA se da por correcta por sÃ­ sola. En cada entrada se distingue entre verificaciÃ³n **ejecutada por el estudiante** y verificaciÃ³n **reportada por la herramienta**. Lo que no se ejecutÃ³ se declara como no verificado.
- Un diagnÃ³stico del editor sin errores no sustituye a `pnpm test`, `pnpm -r typecheck` ni `pnpm --filter web build`.
- Los marcadores `[completar]` indican datos que el estudiante debe confirmar antes de la entrega.

## Herramientas utilizadas

| Herramienta | Para quÃ© se usÃ³ | Acceso al repositorio |
|---|---|---|
| GitHub Copilot (VS Code) | Escribir y modificar cÃ³digo y documentaciÃ³n del repositorio; auditorÃ­a de solo lectura | SÃ­: lee y edita archivos del workspace. En algunas sesiones no pudo ejecutar Node ni pnpm |
| Claude (claude.ai, chat) | Redactar prompts para Copilot; revisar y diagnosticar cÃ³digo y resultados pegados; redactar los documentos del Hito 1; revisiÃ³n de seguridad de dependencias; anÃ¡lisis de alcance | No. Solo ve lo que el estudiante pega o adjunta; no ejecuta el proyecto ni modifica el repositorio |
| Gemini | RedacciÃ³n de prompts y anÃ¡lisis, segÃºn declara el estudiante | [completar] |

## Sesiones con GitHub Copilot

### 2026-11-10 â€” ActualizaciÃ³n de documentaciÃ³n base para el Hito 2 (README y Prompt Maestro)

- **Solicitud:**
  Actualizar los archivos `README.md` y `prompt-app-planos-3d.md`, los cuales tenÃ­an mÃ¡s de un mes de antigÃ¼edad y no reflejaban el estado actual del proyecto. Se instruyÃ³ a la IA para que usara exclusivamente `docs/bitacora-decisiones.md` y `docs/usoia.md` como la Ãºnica fuente de verdad, con el objetivo de preparar el repositorio para la evaluaciÃ³n del Hito 2 (Backend) y reflejar que el desarrollo es realizado por un Ãºnico integrante (Narulian).
- **Generado o ajustado:**
  - `README.md`: Reescritura completa para cumplir con el Anexo B del reglamento. Incluye la promesa de valor actual, estado del proyecto (Hito 2), stack tecnolÃ³gico real, estructura de directorios actualizada y pasos de instalaciÃ³n para una "mÃ¡quina limpia".
  - `prompt-app-planos-3d.md`: SÃ­ntesis de las reglas de dominio extraÃ­das de la bitÃ¡cora (manejo de coordenadas en metros, capas de Konva, `ProjectContext` como fuente de verdad, historial unificado) y directrices estrictas para futuras sesiones de generaciÃ³n de cÃ³digo (ej. "no borrar funcionalidades", "ejecutar typecheck").
- **VerificaciÃ³n:**
  - *Ejecutada por el estudiante:* RevisiÃ³n manual lÃ­nea por lÃ­nea y validaciÃ³n cruzada contra la `bitacora-decisiones.md` para asegurar que no se incluyeron alucinaciones ni tecnologÃ­as descartadas. Se verificÃ³ que el nuevo README cumple con todos los puntos obligatorios del Anexo B.
  - *LimitaciÃ³n:* Al ser archivos de documentaciÃ³n (Markdown), no se requiriÃ³ ejecuciÃ³n de `pnpm build` o `typecheck` para este cambio especÃ­fico, pero se validÃ³ que los comandos de instalaciÃ³n descritos en el nuevo README coinciden con los que actualmente funcionan en el proyecto.

### 2026-11-09 â€” Reconocimiento por foto por habitaciÃ³n, selecciÃ³n flexible de color e historial unificado (Fase 2)

- **Solicitud:**
  1. Integrar el reconocimiento por foto desde el panel de detalle de cada habitaciÃ³n (`RoomDetailPanel`), delimitando la creaciÃ³n de muebles al contorno interior sin solapamientos.
  2. Flexibilizar la selecciÃ³n de color sobre foto (mÃ­nimo 1 y mÃ¡ximo 3 puntos por objetivo) con auto-avance automÃ¡tico de pared a piso al llegar al lÃ­mite y permitir la aplicaciÃ³n de color aunque la foto no detecte muebles.
  3. Implementar ediciÃ³n manual y estandarizaciÃ³n de colores independiente para paredes y suelos, excluyendo explÃ­citamente a los muebles de dicha estandarizaciÃ³n.
  4. Permitir el bloqueo/desbloqueo (tecla `E`) de color para paredes y suelos sin desplegar mallas o sprites de candado en la vista 3D.
  5. Unificar el historial de Deshacer/Rehacer en el contexto compartido para que opere tanto en 2D como en 3D y capture cambios de color, estandarizaciÃ³n y estados de bloqueo.
  6. **RestricciÃ³n explÃ­cita:** No ejecutar pruebas unitarias ni de integraciÃ³n durante la sesiÃ³n.
- **Generado o ajustado:**
  - `RoomDetailPanel.tsx` / `FurnitureFromPhotoModal.tsx`: integraciÃ³n del flujo de escaneo acotado a la habitaciÃ³n seleccionada y validaciÃ³n de espacio disponible dentro del contorno.
  - `usePhotoFurnitureDetection` / modal de foto: lÃ³gica de selecciÃ³n con contadores 1/3 a 3/3, auto-avance de objetivo y cÃ¡lculo promedio de color.
  - `ProjectContext.tsx` y `useFloorPlanHistory.ts`: refactorizaciÃ³n del historial compartido para capturar acciones discretas (colores, bloqueos de pared/piso/mueble, estandarizaciones) e invalidar la pila de rehacer ante nuevas escrituras.
  - `Editor2DScreen.tsx` y `Editor3DScreen.tsx`: inclusiÃ³n de opciones independientes para "Estandarizar paredes" y "Estandarizar suelos", habilitando Deshacer/Rehacer en 3D.
  - `WallDetailPanel.tsx` / `RoomDetailPanel.tsx`: controles de color manual y soporte de bloqueo.
- **VerificaciÃ³n:**
  - *Reportada por Copilot / Asistente:* `pnpm --filter web typecheck` y `pnpm --filter web build` ejecutados y pasados con Ã©xito.

### 2026-11-05 â€” Reordenamiento de flujos, alineaciÃ³n 2D/3D y correcciÃ³n de errores de React (Fases 1, 1.1 y 1.2)

- **Solicitud:** 
  1. Reorganizar el punto de entrada a dos opciones principales: *Canvas en blanco* y *Hogar genÃ©rico* (renombrando el plano cargado a "Hogar genÃ©rico" con habitaciones: HabitaciÃ³n, BaÃ±o, Living y Cocina).
  2. Solucionar bugs en el editor 2D: corregir la teletransportaciÃ³n/salto de muebles al hacer clic (problema en `dragBoundFunc` por mezcla de coordenadas en pÃ­xeles y metros), implementar iconos faltantes (refrigerador, estufa) y garantizar que la selecciÃ³n por clic no mueva el objeto.
  3. Resolver errores de consola de React (`NotFoundError: removeChild` y desmontaje sÃ­ncrono) al alternar entre `/editor-2d` y `/editor-3d`.
- **Generado o ajustado:** 
  - `exampleFloorPlan.ts`: renombrado a "Hogar genÃ©rico" y ajuste de posiciones/categorÃ­as de mobiliario.
  - `Canvas2D.tsx` / `FurnitureIcons.tsx`: correcciÃ³n de `dragBoundFunc` (conversiÃ³n pÃ­xeles/metros con `dragDistance`), centrado de iconos en `item.size`, agregado de iconos faltantes y renderizado en capa propia sobre habitaciones.
  - `RoomLabel3D.tsx` / `Scene3D.tsx`: reemplazo del componente `Html` de Drei por texto 3D procedural para evitar la inserciÃ³n de DOM fuera del Ã¡rbol de React que causaba fallos de desmontaje.
  - `HomeScreen.tsx`, `StartScreen.tsx` y `ProjectContext.tsx`: ajustes en la lÃ³gica de confirmaciÃ³n para pedir guardar solo si existen cambios pendientes sin guardar.
- **VerificaciÃ³n:**
  - *Reportada por Copilot:* `pnpm --filter @floorplan/shared test` (10/10), `pnpm -r typecheck` (4 proyectos) y `pnpm --filter web build` ejecutados exitosamente.
  - *Pruebas en Navegador (Playwright):* 10 transiciones seguidas entre `/editor-2d` y `/editor-3d` sin registrar errores de consola. ComprobaciÃ³n visual de los 7 muebles dentro de sus habitaciones en 2D/3D y verificaciÃ³n del arrastre en ambas direcciones.
- **Commit publicado:** `864f2db` (`fix: align furniture between 2D and 3D`) en la rama `main`.

### 2026-09-29 â€” Fase 0: estructura del monorepo

- **Solicitud:** preparar el monorepo pnpm para la app web de planos, Azure Functions con Prisma, la app Expo y los tipos compartidos; actualizar la documentaciÃ³n inicial.
- **Generado o ajustado:** configuraciÃ³n del workspace, scaffold de Expo y `packages/shared`; reubicaciÃ³n del scaffold web y API existente; README, `.gitignore`, `.env.example`, bitÃ¡cora y este registro.
- **VerificaciÃ³n:** Copilot reportÃ³ que el typecheck recursivo completÃ³ en `api`, `mobile`, `shared` y `web`, pero que el build no quedÃ³ confirmado porque la polÃ­tica de ejecuciÃ³n de PowerShell bloqueÃ³ `pnpm.ps1`. *Ejecutada por el estudiante:* corrigiÃ³ esa polÃ­tica y corriÃ³ `pnpm run build` en su equipo, que completÃ³ sin errores (con un aviso no bloqueante de tamaÃ±o de bundle). Primer commit: `e67697e`.

### 2026-09-29 â€” Hito 1: prototipo navegable

- **Solicitud:** convertir la demo web inicial en un prototipo navegable con onboarding, editores 2D y 3D, datos de ejemplo, documentaciÃ³n actualizada y licencias aclaradas.
- **Generado o ajustado:** rutas con `react-router-dom`; contexto React para compartir los datos de habitaciÃ³n y mobiliario; lienzo 2D con `react-konva`; escena 3D con `react-three-fiber` y `drei`; cotas, medidas y superficie; componentes reutilizables; controles de cÃ¡mara y panel de detalle del mobiliario.
- **Decisiones tÃ©cnicas documentadas:** snapping de los segmentos a incrementos de 45Â° y cierre del polÃ­gono por proximidad al primer vÃ©rtice; un muro como caja por segmento del contorno. Ver la [bitÃ¡cora de decisiones](./bitacora-decisiones.md).
- **VerificaciÃ³n:** *reportada por Copilot:* `pnpm --filter web build` pasÃ³, y se comprobaron en el navegador las rutas, el cÃ¡lculo de Ã¡rea y longitudes, y la selecciÃ³n de muebles. Vite mostrÃ³ una advertencia no bloqueante por el tamaÃ±o del bundle 3D.
- **AutorÃ­a del commit:** el commit `982f83d` incluye a Copilot como coautor.

### 2026-10-01 â€” Referencia normativa OGUC

- **Solicitud:** validaciÃ³n no bloqueante de la altura de los muros contra los mÃ­nimos de la Ordenanza General de Urbanismo y Construcciones.
- **Generado o ajustado:** `normativa.ts` con las alturas mÃ­nimas de recintos habitables, zonas de paso y puertas; altura inicial de muro de 2,30 m; campo editable de altura con aviso bajo el mÃ­nimo; entrada en la bitÃ¡cora.
- **Origen de los valores:** los aportÃ³ el estudiante desde una fuente externa (modulor.cl/oguc). Ni Copilot ni Claude los contrastaron con el texto oficial de la OGUC; la app los presenta como referencia, no como validaciÃ³n legal.
- **VerificaciÃ³n:** *reportada por Copilot:* comprobaciÃ³n en el navegador (sin aviso a 2,30 m; aviso a 2,10 m) y diagnÃ³sticos de TypeScript sin errores. *Ejecutada por el estudiante:* `pnpm --filter web build` exitoso.

### 2026-10-04 y 2026-10-05 â€” Piso de varias habitaciones

- **Solicitud:** ampliar el prototipo de una habitaciÃ³n a un piso de varias habitaciones; editar, dividir y fusionar recintos mediante muros; selecciÃ³n, bloqueo, deshacer y atajos (Q seleccionar, W generar pared, E bloquear, Enter confirmar, Escape cancelar); reposicionar muebles; mantener la integridad al editar elementos bloqueados o muebles superpuestos.
- **Generado o ajustado:** modelo compartido de piso, habitaciones, muros y muebles; datos de ejemplo; operaciones del editor 2D; arrastre de muebles en 3D; reglas de bloqueo y solapamiento; bitÃ¡cora y mapa del producto.
- **VerificaciÃ³n:** *reportada por Copilot:* builds y typechecks en distintas etapas. Durante una reproducciÃ³n en navegador se detectÃ³ que contornos con vÃ©rtices duplicados impedÃ­an fusionar recintos, y se corrigiÃ³. En cambios posteriores de esas solicitudes el estudiante pidiÃ³ no ejecutar tests; el typecheck se ejecutÃ³ y pasÃ³. No se declara validaciÃ³n visual completa de todas las reglas.

### 2026-10-06 â€” DetecciÃ³n de muebles desde foto

- **Solicitud:** crear los muebles del plano a partir de una foto, sin calcular su posiciÃ³n real.
- **Generado o ajustado:** hook `usePhotoFurnitureDetection` (TensorFlow.js y COCO-SSD, cargados bajo demanda y ejecutados en el navegador), modal de revisiÃ³n y correcciÃ³n antes de confirmar, marcador de regiones de color, nuevas funciones en `ProjectContext` y una pantalla de inicio con dos caminos.
- **LÃ­mites declarados:** el modelo reconoce pocas categorÃ­as (silla, sofÃ¡, cama, mesa, TV); lo demÃ¡s cae en "otro". Las posiciones iniciales son aproximadas y el usuario las ajusta a mano. El primer uso necesita internet para descargar el modelo.
- **VerificaciÃ³n:** *reportada por Copilot:* build exitoso. *Ejecutada por el estudiante (2026-10-16):* prueba manual con una foto real; identificÃ³ bien los muebles.

### 2026-10-08 â€” Lote de mejoras del editor

- **Solicitud:** arrastre de muros en 2D, panel de instrucciones, iconos de muebles en 2D, sincronizaciÃ³n 2Dâ†”3D, etiquetas de habitaciÃ³n en 3D con opciÃ³n de ocultarlas, clasificaciÃ³n automÃ¡tica de habitaciones, panel de detalle con contador de muebles, geometrÃ­as 3D de baÃ±era y cama, y tipos de cama.
- **Generado o ajustado:** `roomClassification.ts`, `InstructionsPanel`, `RoomDetailPanel`, `FurnitureIcons`, `RoomLabel3D`, ampliaciÃ³n de `ProjectContext`, categorÃ­as nuevas de mobiliario, geometrÃ­as procedurales, arrastre de muebles y de muros en 2D.
- **Incidencias:** (1) el primer resumen de Copilot omitÃ­a el arrastre de muros y de muebles en 2D; se detectÃ³ al contrastarlo con la especificaciÃ³n y se pidiÃ³ completarlo. (2) DespuÃ©s de los cambios dejÃ³ de funcionar la selecciÃ³n con clic en el 2D; el estudiante lo detectÃ³ y se corrigiÃ³ [completar: causa y arreglo].
- **VerificaciÃ³n:** Copilot no pudo ejecutar Node ni pnpm en gran parte de la sesiÃ³n (solo diagnÃ³sticos del editor, que no sustituyen el build). El estado resultante se verificÃ³ con los comandos del 2026-10-16. El arrastre de muros tiene defectos de diseÃ±o conocidos y su estado actual estÃ¡ por confirmar [completar].

### Fecha por confirmar â€” Lanzador de un clic

- **Solicitud:** un `iniciar-app.bat` que levante la app con doble clic, tanto en un equipo con Node instalado como en uno de la universidad sin instalaciones, con una guÃ­a manual (`docs/instalacion-portatil.md`).
- **Incidencia:** el estudiante ejecutÃ³ el script y fallÃ³ porque `node_modules` estaba desactualizado (`react-router-dom` y `react-konva` sin resolver). Se pidiÃ³ que el script ejecute siempre `pnpm install` antes de iniciar.
- **VerificaciÃ³n:** [completar: confirmar que el script funciona tras el ajuste y la fecha de la sesiÃ³n].

### 2026-10-15 â€” AuditorÃ­a de solo lectura

- **Solicitud:** informe del estado del repositorio (tamaÃ±o de archivos, tests, scripts, seguridad, git y documentaciÃ³n) sin modificar cÃ³digo.
- **Generado:** `auditoria-temporal.md`, no versionado. No incluyÃ³ la ejecuciÃ³n de build, tests ni auditorÃ­a de dependencias.
- **Hallazgos usados despuÃ©s:** un archivo sobre el lÃ­mite de ~500 lÃ­neas (`Editor2DScreen.tsx`, 856 lÃ­neas), ausencia de tests, y este registro sin menciÃ³n de Claude ni Gemini.

### 2026-10-16 â€” Refactor de geometrÃ­a y tests

- **Solicitud:** mover las operaciones puras del editor 2D a `packages/shared`, extraer el historial a un hook y agregar pruebas unitarias sin cambiar el comportamiento.
- **Generado o ajustado:** mÃ³dulos compartidos de geometrÃ­a, muros, divisiÃ³n y fusiÃ³n de recintos y snapping; `useFloorPlanHistory`; pruebas con Vitest; `Editor2DScreen.tsx` pasÃ³ de 856 a 325 lÃ­neas.
- **VerificaciÃ³n:** la sesiÃ³n de Copilot no pudo ejecutar pnpm. *Ejecutada por el estudiante el 2026-10-16:* `pnpm --filter @floorplan/shared test` (10 de 10), `pnpm -r typecheck` (4 proyectos), `pnpm --filter web build` (con aviso de tamaÃ±o de chunks, no bloqueante) y `pnpm audit` (sin vulnerabilidades conocidas).
- **LimitaciÃ³n conocida:** `sameOutline` no reconoce contornos idÃ©nticos con orden inverso, por lo que `addRoom` podrÃ­a duplicarlos.

### 2026-10-16 â€” Nuevo inicio: Tutorial y Empezar

- **Solicitud:** pantalla de inicio con Tutorial (pÃ¡gina provisoria) y Empezar, que ofrece generar desde una imagen o abrir un canvas en blanco; el plano de ejemplo queda como enlace secundario y se pide confirmaciÃ³n antes de reemplazar un plano con contenido.
- **Generado o ajustado:** `HomeScreen`, `StartScreen`, `TutorialScreen`, `initializeBlankCanvas()` en `ProjectContext`, correcciÃ³n del primer clic con plano vacÃ­o y del tipo de evento en `Canvas2D.tsx`, actualizaciÃ³n de mapa del producto, README y bitÃ¡cora.
- **VerificaciÃ³n:** *reportada por Copilot, en navegador:* Tutorial, flujo de imagen (con una imagen sintÃ©tica), canvas en blanco con una habitaciÃ³n de 4 Ã— 3 m (12,00 mÂ²), plano de ejemplo (4 habitaciones, 48,00 mÂ²) y confirmaciÃ³n de reemplazo. *Ejecutada por el estudiante:* los comandos listados en la sesiÃ³n anterior y la prueba con foto real.
- **Limitaciones conocidas:** la vista 2D se reencuadra (80 a 110 px/m) al cerrar la primera habitaciÃ³n; aparece un error de consola de React (desmontar una raÃ­z durante el renderizado) al terminar el flujo de imagen, pendiente de investigar.

## Uso de Claude y Gemini (chat)

### Claude â€” documentos del Hito 1 (2026-09-29)

- **QuÃ© hizo:** redactÃ³ `docs/diagrama-arquitectura.md`, `docs/mapa-producto.md` y `docs/propuesta-comercial-hito1.docx` a partir del prompt maestro del proyecto aportado por el estudiante. Para el problema de mercado hizo bÃºsquedas web y parafraseÃ³ cifras de OPAL AI (blog), Urbanimmersive (comunicado de prensa), Statista (mercado de decoraciÃ³n en Chile) y dos tesis de la Universidad de Chile.
- **DespuÃ©s:** el mapa del producto lo actualizaron el estudiante y Copilot cuando cambiÃ³ el alcance (piso completo, detecciÃ³n por foto, nuevo inicio).
- **VerificaciÃ³n:** Claude revisÃ³ visualmente el `.docx` generado. Las cifras **no estÃ¡n contrastadas todavÃ­a con las fuentes originales**; el estudiante debe hacerlo antes de defenderlas [completar].

### Claude â€” revisiÃ³n de seguridad de dependencias (2026-09-29)

- **QuÃ© hizo:** bÃºsquedas web sobre CVE de Vite (CVE-2026-39363, CVE-2026-39364, CVE-2026-39365), Prisma (CVE-2021-21414), riesgos de cadena de suministro y de configuraciÃ³n en Azure Functions; redactÃ³ la entrada correspondiente de la bitÃ¡cora.
- **VerificaciÃ³n (estudiante, 2026-10-16):** `pnpm audit` sin vulnerabilidades conocidas; versiÃ³n de Vite observada en el build: 6.4.3. ActivaciÃ³n de Dependabot en GitHub: [completar].

### Claude â€” prompts y revisiÃ³n de resultados (2026-09-29 a 2026-10-16)

- **Prompts redactados para Copilot:** estructura del prototipo, lanzador y guÃ­a portÃ¡til, validaciÃ³n OGUC, piso completo, atajos y bloqueo, detecciÃ³n por foto, auditorÃ­a de solo lectura, refactor con tests y nuevo inicio.
- **RevisiÃ³n:** contrastÃ³ los resÃºmenes de Copilot con lo pedido (por ejemplo, los Ã­tems omitidos del lote del 2026-10-08); analizÃ³ `Editor2DScreen.tsx` y `Canvas2D.tsx` pegados por el estudiante y seÃ±alÃ³ posibles causas del fallo de clics y errores de diseÃ±o en el arrastre de muebles y de muros; analizÃ³ el informe de auditorÃ­a y propuso el plan de refactor.
- **Texto de bitÃ¡cora y de este registro:** redactÃ³ borradores que el estudiante adaptÃ³.
- **LÃ­mite:** no accediÃ³ al repositorio ni ejecutÃ³ cÃ³digo del proyecto. Las correcciones las aplicaron Copilot o el estudiante.

### Claude â€” anÃ¡lisis de alcance (2026-09-29 a 2026-10-16)

- EvaluÃ³ la reconstrucciÃ³n 3D desde fotos y recomendÃ³ dejarla fuera del semestre; el estudiante decidiÃ³ implementar solo la detecciÃ³n de muebles desde foto. Las decisiones de alcance son del estudiante.

### Gemini

- **Uso declarado:** redacciÃ³n de prompts y anÃ¡lisis. [completar: quÃ© consultÃ³, por ejemplo la lista de repositorios de referencia para reconstrucciÃ³n desde fotos y la especificaciÃ³n del lote de mejoras del 2026-10-08, si provinieron de Gemini u otra herramienta].


## 2026-11-09 â€” Autosave local del proyecto

- **Herramienta:** GitHub Copilot (VS Code) + ediciÃ³n manual.
- **QuÃ© se pidiÃ³:** persistir automÃ¡ticamente el plano en `localStorage` con debounce, restaurarlo al cargar la app, exponer `lastSavedAt`/`isSaving`/`clearAutosave` en el contexto y actualizar el indicador del sidebar.
- **QuÃ© se generÃ³:** mÃ³dulo `apps/web/src/lib/projectStorage.ts` y cambios en `ProjectContext.tsx`, `Editor2DScreen.tsx` y `Editor3DScreen.tsx`.
- **QuÃ© se verificÃ³ a mano:** no se pudo compilar ni probar en navegador en esta mÃ¡quina (sin Node en el PATH). La lÃ³gica se revisÃ³ por inspecciÃ³n: carga inicial envuelta en try/catch, debounce de 900 ms, limpieza del timer en el cleanup, y manejo de errores de `localStorage` (cuota llena o modo privado) sin romper la app.
- **Pendiente de verificaciÃ³n:** prueba end-to-end en una mÃ¡quina con Node (guardar, recargar la pestaÃ±a, confirmar restauraciÃ³n y el indicador "Autoguardado").

## 2026-11-09 â€” Soporte multi-proyecto

- **Herramienta:** GitHub Copilot (VS Code) + ediciÃ³n manual.
- **QuÃ© se pidiÃ³:** soporte para varios proyectos guardados (lista, abrir, eliminar, renombrar), migraciÃ³n del formato anterior de un solo proyecto, e integraciÃ³n visual en Home.
- **QuÃ© se generÃ³:** reescritura de `projectStorage.ts` y de `ProjectContext.tsx` (multi-proyecto), `HomeScreen.tsx` con lista de proyectos, botones "Renombrar"/"Nuevo" en ambos editores.
- **QuÃ© se verificÃ³ a mano:** no se pudo compilar ni probar en navegador en esta mÃ¡quina (sin Node en el PATH). LÃ³gica revisada por inspecciÃ³n.


## Terceros, licencias y datos

- Dependencias principales del Hito 1 (React, React DOM, React Router DOM, Konva, react-konva, Three.js, `@react-three/fiber`, `@react-three/drei`): declaran MIT; el paquete del proyecto declara `UNLICENSED`. Se deben respetar tambiÃ©n los avisos de sus dependencias transitivas y de recursos de terceros.
- DetecciÃ³n por foto: se agregaron `@tensorflow/tfjs` y `@tensorflow-models/coco-ssd`; su licencia estÃ¡ por verificar [completar]. SegÃºn el diseÃ±o documentado, el anÃ¡lisis de la imagen ocurre en el navegador y la foto no se envÃ­a a un servidor propio; los pesos del modelo se descargan desde un host externo en el primer uso.

## Pendientes de verificaciÃ³n antes de la entrega

- [ ] Contrastar las cifras de la propuesta comercial con las fuentes originales.
- [ ] Contrastar los valores de altura mÃ­nima con el texto oficial de la OGUC.
- [ ] Confirmar la activaciÃ³n de Dependabot o ajustar la entrada de seguridad de la bitÃ¡cora.
- [ ] Verificar la licencia de TensorFlow.js y COCO-SSD.
- [ ] Confirmar que `.npmrc` no conserva `minimum-release-age=0` en el repositorio.
- [ ] Completar los marcadores `[completar]` de este archivo.

Este archivo registra las solicitudes y los cambios reflejados en la bitÃ¡cora y en el historial de trabajo; no sustituye cualquier declaraciÃ³n adicional por sesiÃ³n que exija la polÃ­tica de integridad acadÃ©mica del curso.
