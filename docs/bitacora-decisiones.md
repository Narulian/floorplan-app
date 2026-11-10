# BitÃ¡cora de decisiones

## 2026-11-09 â€” Soporte multi-proyecto (lista de proyectos guardados)

- **DecisiÃ³n:** pasar de un Ãºnico proyecto guardado (`floorplan.autosave.v1`) a una lista de proyectos (`floorplan.projects.v2` con `currentId`), con migraciÃ³n automÃ¡tica del formato anterior. Home muestra la lista de proyectos (nombre, fecha, Abrir, Eliminar) y un botÃ³n "Nuevo proyecto"; los editores incluyen botones "Renombrar" y "Nuevo".
- **Motivo:** el cliente puede tener mÃ¡s de un proyecto guardado; el autosave de un solo proyecto sobrescribÃ­a el trabajo anterior y no permitÃ­a gestionar varios planos.
- **Resultado:** `projectStorage.ts` reescrito con `listProjects`, `upsertProject`, `deleteProject`, `renameProject`, `openProject`, `newProject`; `ProjectContext` gestiona `currentProjectId` y la lista; Home integrado con el diseÃ±o existente (sin banner flotante). El autosave actualiza el proyecto actual en la lista y solo crea entrada nueva cuando hay cambios (evita acumular proyectos vacÃ­os).
- **Alcance y limitaciones:** los nombres por defecto son "Proyecto nuevo"; se renombran con `window.prompt`. No hay bÃºsqueda/filtrado de proyectos. La migraciÃ³n se ejecuta una sola vez al primer acceso.

## 2026-11-09 â€” Autosave para canvas en blanco y hogar genÃ©rico + banner de restauraciÃ³n

- **DecisiÃ³n:** hacer explÃ­cito en la UI que el autosave restaura el Ãºltimo proyecto guardado al abrir la app, con un banner en Home ("Se restaurÃ³ tu Ãºltimo proyecto guardado") y botones "Continuar editando" / "Nuevo proyecto"; ademÃ¡s un botÃ³n "Nuevo" en ambos editores que borra el guardado y crea un proyecto vacÃ­o (con confirmaciÃ³n si hay cambios sin guardar).
- **Motivo:** el autosave es genÃ©rico (reacciona a cambios de `floorPlan`, que es lo que producen `initializeBlankCanvas` y `loadGenericHome`), pero al restaurar automÃ¡ticamente el guardado previo no quedaba claro cÃ³mo empezar de cero ni que ambos flujos (canvas en blanco y hogar genÃ©rico) tambiÃ©n se guardan.
- **Resultado:** `hasSavedProject` y `newProject` expuestos en el contexto; `HomeScreen` muestra el banner cuando existe guardado; ambos editores tienen botÃ³n "Nuevo".

## 2026-11-09 â€” CorrecciÃ³n del autosave (flush al cerrar, guardado manual y errores visibles)

- **DecisiÃ³n:** acortar el debounce de 900 ms a 500 ms, guardar de forma sÃ­ncrona al cerrar/ocultar la pestaÃ±a (`beforeunload`, `pagehide`, `visibilitychange`), exponer `saveNow` para un guardado manual inmediato y mostrar `saveError` en el sidebar en vez de fallar en silencio.
- **Motivo:** el guardado solo ocurrÃ­a tras 900 ms de inactividad, por lo que cerrar la pestaÃ±a antes de ese tiempo perdÃ­a el Ãºltimo cambio; ademÃ¡s, los errores de cuota de `localStorage` (fotos grandes en data URL) no se notificaban.
- **Resultado:** botÃ³n "Guardar ahora" en ambos editores (2D y 3D) fuerza el guardado inmediato; el sidebar muestra "Error al guardar: ..." si falla. El indicador "Autoguardado HH:MM" se actualiza tras cada guardado exitoso.

## 2026-11-09 â€” Autosave local del proyecto (localStorage)

- **DecisiÃ³n:** persistir automÃ¡ticamente el `FloorPlan` actual en `localStorage` (clave `floorplan.autosave.v1`, con versiÃ³n de esquema) con debounce de 900 ms, restaurÃ¡ndolo al montar `ProjectProvider`. Se expone `lastSavedAt`, `isSaving` y `clearAutosave` en el contexto, y el indicador del sidebar muestra "Guardandoâ€¦" / "Autoguardado HH:MM" / el estado manual anterior.
- **Alternativas evaluadas:** guardar solo al pulsar "Guardar" (descartada: el botÃ³n ya solo marcaba `hasUnsavedChanges` y el dato se perdÃ­a al cerrar la pestaÃ±a); persistir en backend (descartada por ahora: el backend es solo un esqueleto, Hito 2); IndexedDB (descartada para el MVP por complejidad, se deja como mejora futura si las fotos en data URL superan el lÃ­mite de 5 MB de localStorage).
- **Motivo:** el prototipo perdÃ­a todo el trabajo al recargar o cerrar la pestaÃ±a, lo que contradecÃ­a la promesa del producto y dificultaba las pruebas con usuarios. El autosave no depende del backend y funciona offline.
- **Resultado:** nuevo mÃ³dulo `apps/web/src/lib/projectStorage.ts` con `saveProjectToStorage`, `loadProjectFromStorage`, `getSavedProjectTimestamp`, `clearProjectStorage` y `hasSavedProject`. `ProjectContext` carga el proyecto guardado al iniciar y programa el guardado con debounce. Indicador actualizado en `Editor2DScreen` y `Editor3DScreen`.
- **Alcance y limitaciones:** el historial (deshacer/rehacer) no se persiste, solo el plano actual. Las fotos grandes en data URL pueden superar el lÃ­mite de localStorage; en ese caso se registra una advertencia en consola y no se rompe la app. `clearAutosave` queda expuesto para borrar el guardado (pendiente de exponer en la UI). No se verificÃ³ en navegador en esta mÃ¡quina por falta de Node en el PATH.



## 2026-11-10 â€” ActualizaciÃ³n de documentaciÃ³n base (README y Prompt Maestro) para alineaciÃ³n con Hito 2

- **DecisiÃ³n:** Utilizar asistencia de IA (GitHub Copilot/LLM) para sintetizar y reescribir desde cero el `README.md` y el `prompt-app-planos-3d.md`, tomando como Ãºnica fuente de verdad los archivos `bitacora-decisiones.md` y `usoia.md` ya existentes.
- **Alternativas evaluadas:** 
  1. Reescritura manual completa (alto riesgo de omitir decisiones tÃ©cnicas previas o detalles de configuraciÃ³n). 
  2. Mantener los archivos obsoletos (incumplimiento del Anexo B y pÃ©rdida de contexto para la IA en futuras sesiones). 
  3. SÃ­ntesis asistida por IA basada en los logs existentes (elegida).
- **Motivo:** Los archivos originales tenÃ­an mÃ¡s de un mes de antigÃ¼edad. No reflejaban la realidad del desarrollo individual (sin equipo), el cambio de enfoque hacia el Backend (Hito 2), ni el stack tecnolÃ³gico consolidado. Era crucial tener un "Prompt Maestro" actualizado para evitar que la IA alucine caracterÃ­sticas descartadas en las prÃ³ximas sesiones de codificaciÃ³n del API.
- **Resultado:** Se generaron versiones actualizadas y coherentes de ambos archivos. El README ahora especifica claramente la estructura de carpetas, el stack y las instrucciones para levantar el proyecto en una mÃ¡quina limpia. El prompt maestro captura las reglas de oro del dominio (ej. `ProjectContext` como fuente de verdad, conversiÃ³n de coordenadas) y las restricciones de arquitectura.
- **VerificaciÃ³n real:** RevisiÃ³n visual y validaciÃ³n cruzada por parte del desarrollador (Narulian) de que toda la informaciÃ³n extraÃ­da de la bitÃ¡cora es precisa, que no se inventaron funcionalidades, y que el formato del README cumple estrictamente con los requisitos del Anexo B del reglamento INGT1003.
- **Limitaciones de la verificaciÃ³n:** La verificaciÃ³n es puramente documental. No se ejecutÃ³ un build del proyecto como consecuencia directa de este cambio, ya que solo se modificaron archivos de texto/markdown. Se asume que las instrucciones de build contenidas en el nuevo README son las mismas que ya estaban funcionando.

## 2026-11-09 â€” Fuente de verdad e historial compartidos entre editores 2D y 3D (Fase 4)

- **DecisiÃ³n:** Mantener el plano, el historial y el estado de guardado en `ProjectContext`; las pantallas 2D y 3D consumen y actualizan ese estado. Las operaciones puras de mobiliario se extraen a `packages/shared` y se cubren con Vitest.
- **Alternativas evaluadas:** duplicar el plano en cada pantalla; conservar el estado local y sincronizar al navegar; centralizar el estado compartido en el contexto. Se eligiÃ³ el contexto, que ya se encuentra por encima de las rutas, para evitar copias divergentes y pÃ©rdida de cambios al cambiar de vista.
- **Motivo:** asegurar que la posiciÃ³n y las propiedades del plano sobrevivan a la navegaciÃ³n, y que las operaciones que modifican el plano participen del historial y marquen cambios sin guardar.
- **Resultado:** las altas detectadas desde foto, ediciones de muebles y altura de muros usan el historial compartido; los movimientos conservan una instantÃ¡nea por gesto; las capas 2D separan rellenos, muebles y muros; colores, bloqueos y altura de muros viven en el plano compartido.
- **VerificaciÃ³n real:** `pnpm --filter @floorplan/shared test` (14 pruebas), `pnpm -r typecheck` (shared, mobile, api y web) y `pnpm --filter web build` pasaron. El build muestra la advertencia existente de chunks mayores a 500 kB. En el navegador se comprobÃ³ el movimiento de un mueble de 2D a 3D y de 3D a 2D, deshacer/rehacer esos movimientos desde la otra vista, selecciÃ³n por clic en 2D sin mover el mueble, cambio de color de un mueble en 3D reflejado en su icono 2D, persistencia de la altura de muro al alternar vistas y diez navegaciones alternadas sin errores de consola.
- **Limitaciones de la verificaciÃ³n:** no se probaron en navegador todas las operaciones de muros, colores de paredes/suelos, estandarizaciÃ³n, bloqueos ni reconocimiento por foto; no se afirma que esos casos queden verificados manualmente. No se verificÃ³ la secuencia completa de aceptaciÃ³n D1â€“D10.

## 2026-11-09 â€” Reconocimiento por foto delimitado por habitaciÃ³n y selecciÃ³n flexible de color

- **DecisiÃ³n:** Mover la acciÃ³n de detecciÃ³n por foto de la pantalla general de inicio al panel de detalle de cada habitaciÃ³n (`RoomDetailPanel`), ajustando la regla de puntuaciÃ³n de color a un rango de 1 a 3 puntos con auto-avance de objetivo (pared â†’ suelo).
- **Motivo:** Evitar que los muebles detectados se posicionen en recintos incorrectos y permitir que el usuario aplique paletas de color a la pared o suelo sin estar obligado a marcar 3 puntos ni a haber detectado muebles en la imagen.
- **Resultado:** Los muebles nuevos se validan contra el contorno real de la habitaciÃ³n receptora. Si no hay espacio suficiente, se notifica en el modal sin crear el objeto. La selecciÃ³n de color calcula el promedio de los puntos marcados (1 a 3) e ignora objetivos sin puntos.

## 2026-11-09 â€” Historial de Deshacer/Rehacer unificado para 2D/3D con soporte de colores y bloqueos

- **DecisiÃ³n:** Mover la gestiÃ³n de historial del estado local de `Editor2DScreen.tsx` al contexto compartido (`ProjectContext.tsx` y `useFloorPlanHistory.ts`), expandiendo las acciones registrables a modificaciones de color, acciones de estandarizaciÃ³n y estados de bloqueo de muebles, paredes y suelos.
- **Motivo:** Anteriormente, los cambios realizados en el visor 3D o las ediciones de color y bloqueo no quedaban registrados en la pila de deshacer, perdiÃ©ndose la capacidad de revertir cambios al alternar de vista.
- **Resultado:** Deshacer/Rehacer funciona de manera transparente tanto en 2D como en 3D. Cualquier modificaciÃ³n posterior a un Deshacer invalida correctamente la pila de Rehacer.

## 2026-11-09 â€” EstandarizaciÃ³n independiente de colores de paredes y suelos

- **DecisiÃ³n:** Separar la funciÃ³n de estandarizaciÃ³n global en dos acciones independientes: **Estandarizar paredes** y **Estandarizar suelos**, excluyendo explÃ­citamente a los muebles de esta operaciÃ³n.
- **Motivo:** Mantener la coherencia estÃ©tica de las superficies arquitectÃ³nicas sin sobreescribir los colores personalizados de los elementos mobiliarios del proyecto.
- **Resultado:** Cada botÃ³n propaga Ãºnicamente el color seleccionado hacia los muros o suelos del plano que no se encuentren en estado bloqueado.

## 2026-11-09 â€” Bloqueo de color en paredes y suelos sin representaciÃ³n visual en 3D

- **DecisiÃ³n:** Permitir el bloqueo de ediciÃ³n de color en paredes y suelos usando el atajo `E`, manteniendo la vista 3D libre de mallas o sprites de candados para estas superficies.
- **Motivo:** Proteger las superficies de cambios accidentales durante estandarizaciones masivas sin recargar visualmente la renderizaciÃ³n tridimensional del piso.

## 2026-11-05 â€” CorrecciÃ³n de la transformaciÃ³n de coordenadas y lÃ­mites de arrastre en editor 2D

- **DecisiÃ³n:** Rehacer la funciÃ³n `dragBoundFunc` en `Canvas2D.tsx` para realizar la conversiÃ³n estricta de coordenadas de escenario (pÃ­xeles de Konva con offset y escala) a coordenadas de mundo (metros del plano).
- **Motivo:** Al hacer clic sobre los muebles en 2D, se calculaban lÃ­mites en metros directamente sobre valores en pÃ­xeles, provocando que los muebles salieran "teletransportados" fuera de las habitaciones y descolocaran la vista 3D.
- **SoluciÃ³n:** Se implementÃ³ una distancia mÃ­nima de arrastre (`dragDistance: 4`) para distinguir la selecciÃ³n simple por clic de la acciÃ³n de mover. La posiciÃ³n $x, z$ del 3D se usa estrictamente como el centro del mueble en 2D.

## 2026-11-05 â€” Reemplazo de etiquetas DOM en Drei por Texto 3D Procedural

- **DecisiÃ³n:** Reemplazar el componente `<Html>` de `@react-three/drei` en `RoomLabel3D.tsx` por geometrÃ­as de texto 3D nativas dentro del canvas WebGL.
- **Motivo:** La inyecciÃ³n de nodos DOM fuera del ciclo de vida de React por parte de `<Html>` generaba excepciones `NotFoundError: removeChild` y advertencias de desmontaje sÃ­ncrono al alternar repetidamente entre las rutas `/editor-2d` y `/editor-3d`.
- **Resultado:** Se eliminaron en un 100% los errores de desmontaje en la consola de React durante la navegaciÃ³n, manteniendo visibles las etiquetas de habitaciÃ³n sobre la escena 3D.

## 2026-11-05 â€” SimplificaciÃ³n del Flujo de Inicio ("Hogar GenÃ©rico")

- **DecisiÃ³n:** La pantalla *Empezar* consolida sus puntos de partida en dos opciones: **Canvas en blanco** y **Hogar genÃ©rico** (4 habitaciones: HabitaciÃ³n, BaÃ±o, Living, Cocina).
- **Motivo:** Evitar cuadros de diÃ¡logo innecesarios que advierten sobre la pÃ©rdida de datos al cargar el prototipo por primera vez. Las alertas de confirmaciÃ³n ahora solo se despliegan si el estado `hasUnsavedChanges` estÃ¡ activado por modificaciones reales del usuario.

## 2026-10-16 â€” Refactor de la geometrÃ­a del editor 2D a `packages/shared`

- **DecisiÃ³n:** mover las funciones puras de geometrÃ­a y ediciÃ³n de planos (Ã¡rea, snapping, divisiÃ³n y fusiÃ³n de recintos, uniÃ³n de muros colineales) desde `Editor2DScreen.tsx` a `packages/shared/src/` y extraer el historial deshacer/rehacer a `useFloorPlanHistory.ts`.
- **Alternativas evaluadas:** dejar todo en el componente; dividirlo en archivos dentro de `apps/web`. Se eligiÃ³ `shared` porque son funciones sin dependencias de React que se pueden probar de forma aislada y que el backend podrÃ¡ reutilizar para validar en el servidor.
- **Motivo:** `Editor2DScreen.tsx` tenÃ­a 856 lÃ­neas, por encima del lÃ­mite de ~500 que se fijÃ³ para que cualquier parte del cÃ³digo sea explicable.
- **Resultado:** `Editor2DScreen.tsx` pasÃ³ a 325 lÃ­neas. Se agregaron 10 tests con Vitest para las funciones movidas. Comportamiento sin cambios en la prueba manual del editor (dibujar, dividir recintos, borrar un muro compartido, deshacer).
- **Alcance y limitaciÃ³n:** `sameOutline` solo reconoce contornos con el mismo orden cÃ­clico, no el inverso; `addRoom` lo usa para detectar duplicados, asÃ­ que un contorno idÃ©ntico con orientaciÃ³n inversa podrÃ­a aÃ±adirse otra vez. Queda documentado y sin corregir.
-  Verificado con `pnpm --filter @floorplan/shared test` (10/10), `pnpm -r typecheck`, `pnpm --filter web build` y `pnpm audit` (sin vulnerabilidades conocidas).

## 2026-10-16 â€” Nuevo inicio: Tutorial / Empezar y canvas en blanco

- **DecisiÃ³n:** la ruta `/` pasa a ser una pantalla con dos opciones, Tutorial y Empezar. Empezar ofrece generar a partir de una imagen o abrir un canvas en blanco. El Tutorial es una pÃ¡gina provisoria hasta que la app estÃ© terminada. Antes de reemplazar un plano con contenido se pide confirmaciÃ³n.
- **Alternativas evaluadas:** mantener la pantalla anterior (foto o plano de ejemplo); quitar el plano de ejemplo. Se conservÃ³ como enlace secundario porque el Hito 1 exige un prototipo navegable con datos de ejemplo.
- **Motivo:** dar un punto de partida claro al usuario nuevo y permitir crear un plano desde cero, no solo editar el de ejemplo.
- **Resultado:** probado en el navegador: Tutorial, flujo de imagen hasta `/editor-3d`, canvas en blanco (cuatro muros de 4 Ã— 3 m, 1 habitaciÃ³n y 12,00 mÂ²), plano de ejemplo (4 habitaciones, 48,00 mÂ²) y la confirmaciÃ³n. `/editor-3d` carga con un plano vacÃ­o.
- **Alcance y limitaciones:** la vista 2D se reencuadra (80 â†’ 110 px/m) al cerrar la primera habitaciÃ³n. Aparece un error de consola de React (desmontar una raÃ­z durante el renderizado) al terminar el flujo de imagen, pendiente de investigar.  La detecciÃ³n de muebles se probÃ³ ademÃ¡s manualmente con una foto real y identificÃ³ bien los muebles.

## 2026-10-08 â€” ValidaciÃ³n de arrastre de muros, muebles y etiquetas

- **DecisiÃ³n:** cerrar la correcciÃ³n del editor 2D/3D con validaciÃ³n real en navegador para que el arrastre de muros, el arrastre de muebles y la clasificaciÃ³n de recintos respondan de forma consistente en la misma sesiÃ³n.
- **AplicaciÃ³n:** se mantiene el flujo de arrastre de muros en 2D con validaciÃ³n de superficie y bloqueo; cada arrastre de muro guarda un snapshot al inicio y agrega una sola entrada al historial al soltarlo, para que deshacer/rehacer revierta el movimiento completo. El movimiento del mueble en 2D se refleja en 3D usando el mismo `moveFurniture` del contexto; y el editor 3D ofrece un toggle para mostrar u ocultar nombres de habitaciÃ³n.
- **Motivo:** la verificaciÃ³n manual en navegador garantiza que la geometrÃ­a, la sincronizaciÃ³n entre pantallas y la clasificaciÃ³n automÃ¡tica se validen con casos reales (baÃ±o con ducha+inodoro y dormitorio con cama).

## 2026-10-06 â€” Muestreo manual de colores en fotos

- **DecisiÃ³n:** antes de detectar muebles, permitir marcar de dos a tres puntos de pared y de suelo sobre la foto; se calcula el color promedio de pequeÃ±as regiones alrededor de esos puntos.
- **AplicaciÃ³n:** los colores confirmados se guardan en la habitaciÃ³n y se usan en los materiales de suelo y muros de la vista 3D. Los muros compartidos usan el color de la primera habitaciÃ³n asociada que tenga un color personalizado.
- **Motivo:** COCO-SSD reconoce objetos, no superficies arquitectÃ³nicas. El marcado manual evita atribuir colores por heurÃ­sticas visuales y mantiene la confirmaciÃ³n bajo control del usuario.

## 2026-10-06 â€” Inicio desde un plano de muestra o una foto

- **DecisiÃ³n:** ofrecer desde el onboarding dos flujos de inicio: cargar el piso de ejemplo ya existente o crear una habitaciÃ³n vacÃ­a de 5 Ã— 5 m para agregar muebles detectados en una foto.
- **Flujo de foto:** la detecciÃ³n y revisiÃ³n ocurren antes de navegar al editor 3D. Las imÃ¡genes se procesan en el dispositivo; no se afirma que la carga inicial del modelo no requiera conexiÃ³n.
- **Motivo:** hacer accesible la detecciÃ³n desde el punto de entrada sin eliminar el recorrido con el piso completo ni confundir la detecciÃ³n 2D de objetos con reconstrucciÃ³n espacial.

## 2026-10-04 â€” Prototipo de piso completo con habitaciones y ediciÃ³n de muros/muebles

- **Atajos y bloqueo:** Q activa Seleccionar y W activa Generar pared. Enter confirma el muro actual y vuelve automÃ¡ticamente a Seleccionar; Escape descarta el trazo pendiente. En Seleccionar, E alterna el bloqueo del muro o mueble seleccionado. Los elementos bloqueados se representan con trazo discontinuo o icono de candado, y no se pueden mover ni eliminar hasta desbloquearlos. Una pared bloqueada no se subdivide ni se fragmenta al dibujar un muro nuevo que se conecta a ella; la conexiÃ³n y el nuevo muro sÃ­ se crean. Los atajos se ignoran mientras el foco estÃ¡ en campos de texto.
- **Continuidad y cÃ¡mara:** los segmentos colineales consecutivos con Ã¡ngulo dentro de una tolerancia de 4Â° se consolidan en una pared cuando su uniÃ³n solo tiene dos segmentos incidentes. Se conserva la esquina cuando hay tres o mÃ¡s segmentos conectados. Durante el arrastre de un mueble se desactivan los controles de cÃ¡mara 3D hasta soltarlo. Si el mueble termina superpuesto al volumen de otro mueble de la habitaciÃ³n, vuelve a su posiciÃ³n anterior.
- **DecisiÃ³n:** reemplazar la Ãºnica habitaciÃ³n de ejemplo por un piso de un nivel con living, cocina, dormitorio y baÃ±o. Se modelan los lÃ­mites de cada habitaciÃ³n (`outline`) por separado de los muros fÃ­sicos (`walls`); cada muro se registra una sola vez y puede referenciar cero habitaciones si aÃºn es un muro abierto, una si es exterior o dos si es compartido. El mobiliario se mantiene asociado a su habitaciÃ³n.
- **Alternativa evaluada:** mantener un Ãºnico polÃ­gono como fuente de geometrÃ­a; duplicar un muro compartido dentro de cada habitaciÃ³n; fusionar las habitaciones automÃ¡ticamente al borrar el muro comÃºn. Se eligiÃ³ separar lÃ­mite espacial y muro editable, evitando duplicados y conservando la forma y pertenencia de los recintos al eliminar un muro compartido.
- **Motivo:** el prototipo de una sola habitaciÃ³n no representaba la escala y relaciones espaciales necesarias para validar un plano residencial. Un piso completo permite revisar la interacciÃ³n entre habitaciones, los muros compartidos, el mobiliario y la vista 3D con datos representativos antes de conectar persistencia.
- **Resultado:** `packages/shared` define `FloorPlan`, `Room`, `Wall` y `FurnitureItem` junto con el piso de ejemplo. El editor 2D selecciona y elimina muros. El dibujo permite trazar muros abiertos, con ajuste a incrementos de 45Â° y snapping a esquinas o puntos de muros cercanos. Un trazo abierto solo aÃ±ade muros fÃ­sicos; un recinto nuevo aparece al cerrar el trazo volviendo al punto inicial o al conectar ambos extremos con el lÃ­mite de una habitaciÃ³n existente. En este Ãºltimo caso se divide el recinto anterior para conservar la superficie total sin solapamiento. El editor 3D permite arrastrar muebles sobre XZ, limitando su centro a la caja delimitadora de la habitaciÃ³n; el clic simple conserva la selecciÃ³n de detalles y la cÃ¡mara queda fija durante el arrastre. Las modificaciones siguen actualizando el estado compartido de `ProjectContext`.
- **DecisiÃ³n complementaria:** las habitaciones se pueden seleccionar y eliminar individualmente. Al borrar una habitaciÃ³n se quitan sus muebles y se limpian las referencias de sus muros; los segmentos que ya no pertenezcan a otra habitaciÃ³n se eliminan. Deshacer una creaciÃ³n de recinto restaura el estado previo completo, retirando tanto la divisiÃ³n como la habitaciÃ³n nueva y manteniendo correcto el contador. DespuÃ©s de eliminar un muro se revisan todas las parejas de habitaciones adyacentes: las que ya no tienen ningÃºn segmento fÃ­sico en su lÃ­mite comÃºn se fusionan, tambiÃ©n si la divisiÃ³n previa de otro recinto dejÃ³ contornos con vÃ©rtices duplicados. Si quedan varias fusiones posibles, se intenta primero conservar la habitaciÃ³n de mayor superficie y absorber en ella los recintos menores. Se unen sus contornos y muebles, se actualizan las referencias restantes y el contador baja; la operaciÃ³n tambiÃ©n se puede deshacer.
- **Alcance y limitaciÃ³n:** â€œGuardarâ€ sigue siendo el indicador local del prototipo; no hay persistencia remota.

## 2026-10-05 â€” Consistencia del alcance y reglas de ediciÃ³n

- **DecisiÃ³n:** mantener el plano de ejemplo como un piso completo con varios recintos y describir en el mapa del producto las capacidades actuales del editor 2D y 3D, en vez del alcance previo de una habitaciÃ³n Ãºnica.
- **Reglas de integridad espacial:** una pared bloqueada puede recibir un muro nuevo como uniÃ³n, pero no puede ser fragmentada para formar esa conexiÃ³n. Si al soltar un mueble este se superpone en planta con otro de su habitaciÃ³n, se restaura su posiciÃ³n anterior.
- **DocumentaciÃ³n de estado:** el video de demostraciÃ³n se mantiene pendiente de realizaciÃ³n. El registro de uso de IA incluye la continuaciÃ³n del trabajo del Hito 1 y las verificaciones realmente efectuadas; Narulian debe revisar y poder explicar el material antes de entregarlo.

## 2026-10-01 â€” Referencia normativa para altura de muros

- **DecisiÃ³n:** usar 2,30 m como altura inicial de los muros del editor 3D y advertir, sin bloquear guardado ni ediciÃ³n, cuando la altura indicada sea menor.
- **Motivo:** ofrecer una referencia bÃ¡sica para recintos habitables sin presentar el prototipo como una herramienta de certificaciÃ³n legal; los requisitos pueden variar por el Plan Regulador Comunal.
- **Fuente:** Ordenanza General de Urbanismo y Construcciones (OGUC), referencia en [modulor.cl/oguc](https://modulor.cl/oguc/).

## 2026-09-29 â€” Estructura inicial del monorepo

- **DecisiÃ³n:** mantener pnpm y organizar web, API y mÃ³vil en `apps/`, con tipos comunes en `packages/shared/`.
- **Alternativas evaluadas:** repositorios separados por plataforma; npm como gestor de paquetes.
- **Motivo:** un Ãºnico historial facilita la entrega acadÃ©mica y pnpm comparte dependencias sin cambiar el stack ya iniciado.
- **Resultado o incidencia:** el prototipo inicial estaba dentro de una carpeta anidada. Se reubicaron `apps/`, `db/` y `docs/` a la raÃ­z GitHub, preservando sus archivos.
- **Pendiente:** crear PostgreSQL en Azure y agregar los enlaces reales de documentos y demostraciÃ³n.

## 2026-09-29 â€” Prototipo navegable de editores 2D y 3D

- **DecisiÃ³n:** usar `react-router-dom` para separar onboarding, editor 2D y editor 3D; compartir el plano y el mobiliario entre editores mediante React Context.
- **Alternativas evaluadas:** mantener la demo 3D en el punto de entrada; duplicar el estado de ejemplo por pantalla. Se eligieron pantallas independientes y estado compartido en memoria para que los cambios del plano se reflejen en la vista 3D durante la sesiÃ³n.
- **DecisiÃ³n:** construir el lienzo 2D con `react-konva` y ajustar cada segmento a incrementos de 45Â° (incluidos 0Â°, 45Â° y 90Â°). Cerrar el perÃ­metro haciendo clic a menos de 0,25 m del primer vÃ©rtice cuando hay al menos tres vÃ©rtices.
- **Motivo:** el ajuste da una direcciÃ³n predecible a cada muro y el cierre por proximidad hace posible completar un contorno sin depender de un botÃ³n aparte. Las medidas de los segmentos y el Ã¡rea se calculan a partir de los vÃ©rtices en metros.
- **DecisiÃ³n:** conservar `react-three-fiber` y `drei` para la escena 3D. Generar un tramo de muro por segmento del perÃ­metro como caja de 2,5 m de alto y 0,14 m de espesor (alto parametrizable en el componente); ofrecer cÃ¡mara orbital y controles en primera persona.
- **Alternativas evaluadas:** aÃ±adir geometrÃ­as/activos externos para muebles en el prototipo. Se mantuvieron muebles de ejemplo como cajas para evitar activos adicionales y habilitar selecciÃ³n y ediciÃ³n de color, nota y foto.
- **Resultado o incidencia:** se implementaron tres pantallas navegables, datos de ejemplo y visualizaciÃ³n compartida 2D/3D. La compilaciÃ³n de producciÃ³n y las comprobaciones funcionales en navegador finalizaron correctamente. Vite conserva una advertencia no bloqueante de tamaÃ±o del bundle 3D.
- **Alcance y limitaciÃ³n:** los datos viven en estado React durante la sesiÃ³n; el botÃ³n Guardar solo actualiza el indicador de estado. No hay persistencia en backend ni almacenamiento permanente de imÃ¡genes en esta fase.
- **Herramientas:** los cambios de cÃ³digo de esta implementaciÃ³n se realizaron con GitHub Copilot en Visual Studio Code.

## 2026-09-29 â€” RevisiÃ³n de seguridad de dependencias (Hito 1)

**Contexto:** antes de avanzar al Hito 2 (backend real conectado a Postgres), se hizo una
revisiÃ³n de CVEs conocidos en las dependencias principales del stack, apoyada en
cve.org, nvd.nist.gov y GitHub Security Advisories.

**Hallazgos:**

- **Vite (dev server):** CVE-2026-39363, CVE-2026-39364 y CVE-2026-39365 â€” el WebSocket
  del servidor de desarrollo permitÃ­a leer archivos arbitrarios (incluido `.env`)
  saltÃ¡ndose `server.fs.deny`, sin necesitar autenticaciÃ³n. Corregido en Vite 6.4.2 /
  7.3.2 / 8.0.5.
  - **AcciÃ³n:** verificar versiÃ³n instalada con `pnpm ls vite --filter web` y
    actualizar si es anterior a esas versiones. El dev server nunca se expone fuera
    de `localhost`.
- **Prisma:** el Ãºnico CVE histÃ³rico relevante (CVE-2021-21414, inyecciÃ³n de comandos
  en `@prisma/sdk`) afectaba una funciÃ³n interna del CLI, no el uso normal del
  cliente, y estÃ¡ corregido desde 2021. Sin CVE abierto actualmente.
  - **AcciÃ³n:** nunca usar `$queryRawUnsafe` con strings concatenados del usuario;
    usar siempre los mÃ©todos parametrizados de Prisma o `$queryRaw` con template
    literals.
- **Cadena de suministro (supply chain):** el riesgo mayor no es un CVE puntual sino
  paquetes transitivos comprometidos o typosquatted, dado el volumen de dependencias
  del monorepo (konva, three, @react-three/fiber, @react-three/drei, etc.).
  - **AcciÃ³n:** correr `pnpm audit` despuÃ©s de cada instalaciÃ³n nueva; Dependabot
    activado en GitHub (Settings â†’ Security â†’ Dependabot) para alertas automÃ¡ticas.
- **Azure Functions:** sin CVE de NVD asociado, pero riesgos de configuraciÃ³n a
  vigilar: `authLevel: "anonymous"` en endpoints que deberÃ­an requerir clave, CORS
  abierto con `*` en vez del dominio real, y secretos en `local.settings.json`
  (ya cubierto por `.gitignore` desde la Fase 0).

**DecisiÃ³n:** se documenta como checklist de seguridad recurrente, a revisar antes de
cada hito â€” no es un cambio de stack, es una prÃ¡ctica que se incorpora al proceso.

## 2026-11-09 â€” Pausa del agregado manual de muebles (Fase 3)

- **DecisiÃ³n:** mantener `manualFurniture: false` en `apps/web/src/config/features.ts`
  y comprobar esa bandera en los manejadores de interfaz antes de aceptar una inserciÃ³n
  de origen manual. Las inserciones identificadas explÃ­citamente como provenientes de
  una foto no se bloquean.
- **Alternativas evaluadas:** borrar el cÃ³digo (descartada porque elimina la posibilidad
  de reactivarlo y contradice la conservaciÃ³n de funcionalidades); ocultar solo la
  interfaz (descartada como protecciÃ³n insuficiente frente a llamadas al manejador);
  usar una bandera (elegida para centralizar la pausa sin modificar la funciÃ³n
  `addFurniture` del contexto que utiliza el reconocimiento por foto).
- **Motivo:** la fase requiere pausar, no eliminar, el agregado manual, preservando el
  reconocimiento fotogrÃ¡fico y las demÃ¡s operaciones del mobiliario.
- **Resultado:** existe una bandera desactivada y los manejadores de interfaz rechazan
  explÃ­citamente las solicitudes etiquetadas como manuales; el flujo fotogrÃ¡fico se
  etiqueta como tal y conserva su llamada al contexto. El botÃ³n fotogrÃ¡fico se presenta
  como Â«Reconocer muebles desde fotoÂ».
- **CÃ³mo reactivarlo:** cambiar `manualFurniture` a `true` y volver a exponer o
  implementar la interfaz manual correspondiente. DespuÃ©s de probarla, restaurar la
  bandera a `false` si la pausa debe continuar.
- **Limitaciones:** el diagnÃ³stico de esta fase no encontrÃ³ botones, catÃ¡logos, listas
  arrastrables ni atajos de inserciÃ³n manual en 2D o 3D. Por tanto, no hay una
  funcionalidad manual existente que reaparezca al cambiar la bandera; la bandera
  guarda el punto de control en los manejadores y cualquier nueva entrada manual debe
  invocarlos con origen `manual`. El estado inicial no requerÃ­a ocultar controles
  manuales ni desactivar un atajo de inserciÃ³n.
