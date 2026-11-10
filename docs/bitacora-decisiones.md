# Bitácora de decisiones

## 2026-11-10 — Esquema inicial de usuarios, proyectos y planes en MySQL

- **Decisión:** definir el modelo relacional del Hito 2 en MySQL con Prisma: `User` (email único y hash de contraseña), `Project` (propietario `userId` con borrado en cascada) y `Plan` (contenido JSON con borrado en cascada desde el proyecto).
- **Artefactos:** `apps/api/prisma/schema.prisma`, migración `20261110120000_init_users_projects`, `migration_lock.toml` y `db/init.sql` para ejecutar el DDL desde DataGrip. Se agregan los comandos `db:migrate`, `db:migrate:dev`, `db:studio` y `prisma:validate`.
- **Aislamiento entre usuarios:** el esquema por sí solo no impide accesos indebidos; la capa de servicios debe filtrar siempre por el `userId` de la sesión y responder `404` ante recursos ajenos. Las relaciones con `ON DELETE CASCADE` evitan proyectos y planes huérfanos.
- **Verificación:** `prisma validate` y `prisma migrate diff` se ejecutaron correctamente con Prisma 6.19.3. La migración no se aplicó a un servidor real porque aún no hay una instancia MySQL disponible; la conexión de la API, el CRUD y las pruebas de aislamiento siguen pendientes.
- **DataGrip:** es el cliente para conectarse, ejecutar el DDL e inspeccionar las tablas; no es el servidor ni el proveedor de hosting. La elección del servidor MySQL continúa pendiente.

## 2026-11-10 — Cambio de PostgreSQL a MySQL y uso de DataGrip

- **Decisión:** para el Hito 2, el equipo decide usar MySQL con Prisma ORM y DataGrip como cliente gráfico de administración. Se cambia el proveedor del esquema Prisma a `mysql`; DataGrip no es un servidor ni determina el proveedor de base de datos.
- **Trazabilidad:** la propuesta comercial del Hito 1 especificaba PostgreSQL en Azure Database for PostgreSQL. El equipo cambia a MySQL porque FSUni ya tiene experiencia con este motor y se enfocará en la capa de datos; esta razón debe reflejarse en los documentos del Hito 2 y su tabla de trazabilidad. DataGrip es solo el cliente de administración. La selección del proveedor/servidor MySQL queda pendiente.
- **Alcance actual:** cambiar el proveedor Prisma no equivale a disponer de persistencia funcional. La instancia MySQL, la conexión desde la API, las migraciones versionadas en `/db` y las operaciones de lectura/escritura siguen pendientes. El cliente web conserva su persistencia local en `localStorage`.
- **Configuración y credenciales:** `DATABASE_URL` debe apuntar a MySQL mediante variables de entorno. Los valores del `.env.example` y `local.settings.json.example` son marcadores ficticios; no deben incluirse credenciales reales en el repositorio.
- **Verificación:** el esquema Prisma y los ejemplos de configuración se actualizaron para MySQL; `pnpm db:generate` generó correctamente Prisma Client 6.19.3. No se conectó a un servidor MySQL; la aplicación de migraciones y la verificación de persistencia real siguen pendientes.

## 2026-11-09 �?" Soporte multi-proyecto (lista de proyectos guardados)

- **Decisión:** pasar de un único proyecto guardado (`floorplan.autosave.v1`) a una lista de proyectos (`floorplan.projects.v2` con `currentId`), con migración automática del formato anterior. Home muestra la lista de proyectos (nombre, fecha, Abrir, Eliminar) y un botón "Nuevo proyecto"; los editores incluyen botones "Renombrar" y "Nuevo".
- **Motivo:** el cliente puede tener más de un proyecto guardado; el autosave de un solo proyecto sobrescribía el trabajo anterior y no permitía gestionar varios planos.
- **Resultado:** `projectStorage.ts` reescrito con `listProjects`, `upsertProject`, `deleteProject`, `renameProject`, `openProject`, `newProject`; `ProjectContext` gestiona `currentProjectId` y la lista; Home integrado con el diseño existente (sin banner flotante). El autosave actualiza el proyecto actual en la lista y solo crea entrada nueva cuando hay cambios (evita acumular proyectos vacíos).
- **Alcance y limitaciones:** los nombres por defecto son "Proyecto nuevo"; se renombran con `window.prompt`. No hay búsqueda/filtrado de proyectos. La migración se ejecuta una sola vez al primer acceso.

## 2026-11-09 �?" Autosave para canvas en blanco y hogar genérico + banner de restauración

- **Decisión:** hacer explícito en la UI que el autosave restaura el último proyecto guardado al abrir la app, con un banner en Home ("Se restauró tu último proyecto guardado") y botones "Continuar editando" / "Nuevo proyecto"; además un botón "Nuevo" en ambos editores que borra el guardado y crea un proyecto vacío (con confirmación si hay cambios sin guardar).
- **Motivo:** el autosave es genérico (reacciona a cambios de `floorPlan`, que es lo que producen `initializeBlankCanvas` y `loadGenericHome`), pero al restaurar automáticamente el guardado previo no quedaba claro cómo empezar de cero ni que ambos flujos (canvas en blanco y hogar genérico) también se guardan.
- **Resultado:** `hasSavedProject` y `newProject` expuestos en el contexto; `HomeScreen` muestra el banner cuando existe guardado; ambos editores tienen botón "Nuevo".

## 2026-11-09 �?" Corrección del autosave (flush al cerrar, guardado manual y errores visibles)

- **Decisión:** acortar el debounce de 900 ms a 500 ms, guardar de forma síncrona al cerrar/ocultar la pestaña (`beforeunload`, `pagehide`, `visibilitychange`), exponer `saveNow` para un guardado manual inmediato y mostrar `saveError` en el sidebar en vez de fallar en silencio.
- **Motivo:** el guardado solo ocurría tras 900 ms de inactividad, por lo que cerrar la pestaña antes de ese tiempo perdía el último cambio; además, los errores de cuota de `localStorage` (fotos grandes en data URL) no se notificaban.
- **Resultado:** botón "Guardar ahora" en ambos editores (2D y 3D) fuerza el guardado inmediato; el sidebar muestra "Error al guardar: ..." si falla. El indicador "Autoguardado HH:MM" se actualiza tras cada guardado exitoso.

## 2026-11-09 �?" Autosave local del proyecto (localStorage)

- **Decisión:** persistir automáticamente el `FloorPlan` actual en `localStorage` (clave `floorplan.autosave.v1`, con versión de esquema) con debounce de 900 ms, restaurándolo al montar `ProjectProvider`. Se expone `lastSavedAt`, `isSaving` y `clearAutosave` en el contexto, y el indicador del sidebar muestra "Guardando�?�" / "Autoguardado HH:MM" / el estado manual anterior.
- **Alternativas evaluadas:** guardar solo al pulsar "Guardar" (descartada: el botón ya solo marcaba `hasUnsavedChanges` y el dato se perdía al cerrar la pestaña); persistir en backend (descartada por ahora: el backend es solo un esqueleto, Hito 2); IndexedDB (descartada para el MVP por complejidad, se deja como mejora futura si las fotos en data URL superan el límite de 5 MB de localStorage).
- **Motivo:** el prototipo perdía todo el trabajo al recargar o cerrar la pestaña, lo que contradecía la promesa del producto y dificultaba las pruebas con usuarios. El autosave no depende del backend y funciona offline.
- **Resultado:** nuevo módulo `apps/web/src/lib/projectStorage.ts` con `saveProjectToStorage`, `loadProjectFromStorage`, `getSavedProjectTimestamp`, `clearProjectStorage` y `hasSavedProject`. `ProjectContext` carga el proyecto guardado al iniciar y programa el guardado con debounce. Indicador actualizado en `Editor2DScreen` y `Editor3DScreen`.
- **Alcance y limitaciones:** el historial (deshacer/rehacer) no se persiste, solo el plano actual. Las fotos grandes en data URL pueden superar el límite de localStorage; en ese caso se registra una advertencia en consola y no se rompe la app. `clearAutosave` queda expuesto para borrar el guardado (pendiente de exponer en la UI). No se verificó en navegador en esta máquina por falta de Node en el PATH.



## 2026-11-10 �?" Actualización de documentación base (README y Prompt Maestro) para alineación con Hito 2

- **Decisión:** Utilizar asistencia de IA (GitHub Copilot/LLM) para sintetizar y reescribir desde cero el `README.md` y el `prompt-app-planos-3d.md`, tomando como única fuente de verdad los archivos `bitacora-decisiones.md` y `usoia.md` ya existentes.
- **Alternativas evaluadas:** 
  1. Reescritura manual completa (alto riesgo de omitir decisiones técnicas previas o detalles de configuración). 
  2. Mantener los archivos obsoletos (incumplimiento del Anexo B y pérdida de contexto para la IA en futuras sesiones). 
  3. Síntesis asistida por IA basada en los logs existentes (elegida).
- **Motivo:** Los archivos originales tenían más de un mes de antigüedad. No reflejaban la realidad del desarrollo individual (sin equipo), el cambio de enfoque hacia el Backend (Hito 2), ni el stack tecnológico consolidado. Era crucial tener un "Prompt Maestro" actualizado para evitar que la IA alucine características descartadas en las próximas sesiones de codificación del API.
- **Resultado:** Se generaron versiones actualizadas y coherentes de ambos archivos. El README ahora especifica claramente la estructura de carpetas, el stack y las instrucciones para levantar el proyecto en una máquina limpia. El prompt maestro captura las reglas de oro del dominio (ej. `ProjectContext` como fuente de verdad, conversión de coordenadas) y las restricciones de arquitectura.
- **Verificación real:** Revisión visual y validación cruzada por parte del desarrollador (Narulian) de que toda la información extraída de la bitácora es precisa, que no se inventaron funcionalidades, y que el formato del README cumple estrictamente con los requisitos del Anexo B del reglamento INGT1003.
- **Limitaciones de la verificación:** La verificación es puramente documental. No se ejecutó un build del proyecto como consecuencia directa de este cambio, ya que solo se modificaron archivos de texto/markdown. Se asume que las instrucciones de build contenidas en el nuevo README son las mismas que ya estaban funcionando.

## 2026-11-09 �?" Fuente de verdad e historial compartidos entre editores 2D y 3D (Fase 4)

- **Decisión:** Mantener el plano, el historial y el estado de guardado en `ProjectContext`; las pantallas 2D y 3D consumen y actualizan ese estado. Las operaciones puras de mobiliario se extraen a `packages/shared` y se cubren con Vitest.
- **Alternativas evaluadas:** duplicar el plano en cada pantalla; conservar el estado local y sincronizar al navegar; centralizar el estado compartido en el contexto. Se eligió el contexto, que ya se encuentra por encima de las rutas, para evitar copias divergentes y pérdida de cambios al cambiar de vista.
- **Motivo:** asegurar que la posición y las propiedades del plano sobrevivan a la navegación, y que las operaciones que modifican el plano participen del historial y marquen cambios sin guardar.
- **Resultado:** las altas detectadas desde foto, ediciones de muebles y altura de muros usan el historial compartido; los movimientos conservan una instantánea por gesto; las capas 2D separan rellenos, muebles y muros; colores, bloqueos y altura de muros viven en el plano compartido.
- **Verificación real:** `pnpm --filter @floorplan/shared test` (14 pruebas), `pnpm -r typecheck` (shared, mobile, api y web) y `pnpm --filter web build` pasaron. El build muestra la advertencia existente de chunks mayores a 500 kB. En el navegador se comprobó el movimiento de un mueble de 2D a 3D y de 3D a 2D, deshacer/rehacer esos movimientos desde la otra vista, selección por clic en 2D sin mover el mueble, cambio de color de un mueble en 3D reflejado en su icono 2D, persistencia de la altura de muro al alternar vistas y diez navegaciones alternadas sin errores de consola.
- **Limitaciones de la verificación:** no se probaron en navegador todas las operaciones de muros, colores de paredes/suelos, estandarización, bloqueos ni reconocimiento por foto; no se afirma que esos casos queden verificados manualmente. No se verificó la secuencia completa de aceptación D1�?"D10.

## 2026-11-09 �?" Reconocimiento por foto delimitado por habitación y selección flexible de color

- **Decisión:** Mover la acción de detección por foto de la pantalla general de inicio al panel de detalle de cada habitación (`RoomDetailPanel`), ajustando la regla de puntuación de color a un rango de 1 a 3 puntos con auto-avance de objetivo (pared �?' suelo).
- **Motivo:** Evitar que los muebles detectados se posicionen en recintos incorrectos y permitir que el usuario aplique paletas de color a la pared o suelo sin estar obligado a marcar 3 puntos ni a haber detectado muebles en la imagen.
- **Resultado:** Los muebles nuevos se validan contra el contorno real de la habitación receptora. Si no hay espacio suficiente, se notifica en el modal sin crear el objeto. La selección de color calcula el promedio de los puntos marcados (1 a 3) e ignora objetivos sin puntos.

## 2026-11-09 �?" Historial de Deshacer/Rehacer unificado para 2D/3D con soporte de colores y bloqueos

- **Decisión:** Mover la gestión de historial del estado local de `Editor2DScreen.tsx` al contexto compartido (`ProjectContext.tsx` y `useFloorPlanHistory.ts`), expandiendo las acciones registrables a modificaciones de color, acciones de estandarización y estados de bloqueo de muebles, paredes y suelos.
- **Motivo:** Anteriormente, los cambios realizados en el visor 3D o las ediciones de color y bloqueo no quedaban registrados en la pila de deshacer, perdiéndose la capacidad de revertir cambios al alternar de vista.
- **Resultado:** Deshacer/Rehacer funciona de manera transparente tanto en 2D como en 3D. Cualquier modificación posterior a un Deshacer invalida correctamente la pila de Rehacer.

## 2026-11-09 �?" Estandarización independiente de colores de paredes y suelos

- **Decisión:** Separar la función de estandarización global en dos acciones independientes: **Estandarizar paredes** y **Estandarizar suelos**, excluyendo explícitamente a los muebles de esta operación.
- **Motivo:** Mantener la coherencia estética de las superficies arquitectónicas sin sobreescribir los colores personalizados de los elementos mobiliarios del proyecto.
- **Resultado:** Cada botón propaga únicamente el color seleccionado hacia los muros o suelos del plano que no se encuentren en estado bloqueado.

## 2026-11-09 �?" Bloqueo de color en paredes y suelos sin representación visual en 3D

- **Decisión:** Permitir el bloqueo de edición de color en paredes y suelos usando el atajo `E`, manteniendo la vista 3D libre de mallas o sprites de candados para estas superficies.
- **Motivo:** Proteger las superficies de cambios accidentales durante estandarizaciones masivas sin recargar visualmente la renderización tridimensional del piso.

## 2026-11-05 �?" Corrección de la transformación de coordenadas y límites de arrastre en editor 2D

- **Decisión:** Rehacer la función `dragBoundFunc` en `Canvas2D.tsx` para realizar la conversión estricta de coordenadas de escenario (píxeles de Konva con offset y escala) a coordenadas de mundo (metros del plano).
- **Motivo:** Al hacer clic sobre los muebles en 2D, se calculaban límites en metros directamente sobre valores en píxeles, provocando que los muebles salieran "teletransportados" fuera de las habitaciones y descolocaran la vista 3D.
- **Solución:** Se implementó una distancia mínima de arrastre (`dragDistance: 4`) para distinguir la selección simple por clic de la acción de mover. La posición $x, z$ del 3D se usa estrictamente como el centro del mueble en 2D.

## 2026-11-05 �?" Reemplazo de etiquetas DOM en Drei por Texto 3D Procedural

- **Decisión:** Reemplazar el componente `<Html>` de `@react-three/drei` en `RoomLabel3D.tsx` por geometrías de texto 3D nativas dentro del canvas WebGL.
- **Motivo:** La inyección de nodos DOM fuera del ciclo de vida de React por parte de `<Html>` generaba excepciones `NotFoundError: removeChild` y advertencias de desmontaje síncrono al alternar repetidamente entre las rutas `/editor-2d` y `/editor-3d`.
- **Resultado:** Se eliminaron en un 100% los errores de desmontaje en la consola de React durante la navegación, manteniendo visibles las etiquetas de habitación sobre la escena 3D.

## 2026-11-05 �?" Simplificación del Flujo de Inicio ("Hogar Genérico")

- **Decisión:** La pantalla *Empezar* consolida sus puntos de partida en dos opciones: **Canvas en blanco** y **Hogar genérico** (4 habitaciones: Habitación, Baño, Living, Cocina).
- **Motivo:** Evitar cuadros de diálogo innecesarios que advierten sobre la pérdida de datos al cargar el prototipo por primera vez. Las alertas de confirmación ahora solo se despliegan si el estado `hasUnsavedChanges` está activado por modificaciones reales del usuario.

## 2026-10-16 �?" Refactor de la geometría del editor 2D a `packages/shared`

- **Decisión:** mover las funciones puras de geometría y edición de planos (área, snapping, división y fusión de recintos, unión de muros colineales) desde `Editor2DScreen.tsx` a `packages/shared/src/` y extraer el historial deshacer/rehacer a `useFloorPlanHistory.ts`.
- **Alternativas evaluadas:** dejar todo en el componente; dividirlo en archivos dentro de `apps/web`. Se eligió `shared` porque son funciones sin dependencias de React que se pueden probar de forma aislada y que el backend podrá reutilizar para validar en el servidor.
- **Motivo:** `Editor2DScreen.tsx` tenía 856 líneas, por encima del límite de ~500 que se fijó para que cualquier parte del código sea explicable.
- **Resultado:** `Editor2DScreen.tsx` pasó a 325 líneas. Se agregaron 10 tests con Vitest para las funciones movidas. Comportamiento sin cambios en la prueba manual del editor (dibujar, dividir recintos, borrar un muro compartido, deshacer).
- **Alcance y limitación:** `sameOutline` solo reconoce contornos con el mismo orden cíclico, no el inverso; `addRoom` lo usa para detectar duplicados, así que un contorno idéntico con orientación inversa podría añadirse otra vez. Queda documentado y sin corregir.
-  Verificado con `pnpm --filter @floorplan/shared test` (10/10), `pnpm -r typecheck`, `pnpm --filter web build` y `pnpm audit` (sin vulnerabilidades conocidas).

## 2026-10-16 �?" Nuevo inicio: Tutorial / Empezar y canvas en blanco

- **Decisión:** la ruta `/` pasa a ser una pantalla con dos opciones, Tutorial y Empezar. Empezar ofrece generar a partir de una imagen o abrir un canvas en blanco. El Tutorial es una página provisoria hasta que la app esté terminada. Antes de reemplazar un plano con contenido se pide confirmación.
- **Alternativas evaluadas:** mantener la pantalla anterior (foto o plano de ejemplo); quitar el plano de ejemplo. Se conservó como enlace secundario porque el Hito 1 exige un prototipo navegable con datos de ejemplo.
- **Motivo:** dar un punto de partida claro al usuario nuevo y permitir crear un plano desde cero, no solo editar el de ejemplo.
- **Resultado:** probado en el navegador: Tutorial, flujo de imagen hasta `/editor-3d`, canvas en blanco (cuatro muros de 4 �- 3 m, 1 habitación y 12,00 m²), plano de ejemplo (4 habitaciones, 48,00 m²) y la confirmación. `/editor-3d` carga con un plano vacío.
- **Alcance y limitaciones:** la vista 2D se reencuadra (80 �?' 110 px/m) al cerrar la primera habitación. Aparece un error de consola de React (desmontar una raíz durante el renderizado) al terminar el flujo de imagen, pendiente de investigar.  La detección de muebles se probó además manualmente con una foto real y identificó bien los muebles.

## 2026-10-08 �?" Validación de arrastre de muros, muebles y etiquetas

- **Decisión:** cerrar la corrección del editor 2D/3D con validación real en navegador para que el arrastre de muros, el arrastre de muebles y la clasificación de recintos respondan de forma consistente en la misma sesión.
- **Aplicación:** se mantiene el flujo de arrastre de muros en 2D con validación de superficie y bloqueo; cada arrastre de muro guarda un snapshot al inicio y agrega una sola entrada al historial al soltarlo, para que deshacer/rehacer revierta el movimiento completo. El movimiento del mueble en 2D se refleja en 3D usando el mismo `moveFurniture` del contexto; y el editor 3D ofrece un toggle para mostrar u ocultar nombres de habitación.
- **Motivo:** la verificación manual en navegador garantiza que la geometría, la sincronización entre pantallas y la clasificación automática se validen con casos reales (baño con ducha+inodoro y dormitorio con cama).

## 2026-10-06 �?" Muestreo manual de colores en fotos

- **Decisión:** antes de detectar muebles, permitir marcar de dos a tres puntos de pared y de suelo sobre la foto; se calcula el color promedio de pequeñas regiones alrededor de esos puntos.
- **Aplicación:** los colores confirmados se guardan en la habitación y se usan en los materiales de suelo y muros de la vista 3D. Los muros compartidos usan el color de la primera habitación asociada que tenga un color personalizado.
- **Motivo:** COCO-SSD reconoce objetos, no superficies arquitectónicas. El marcado manual evita atribuir colores por heurísticas visuales y mantiene la confirmación bajo control del usuario.

## 2026-10-06 �?" Inicio desde un plano de muestra o una foto

- **Decisión:** ofrecer desde el onboarding dos flujos de inicio: cargar el piso de ejemplo ya existente o crear una habitación vacía de 5 �- 5 m para agregar muebles detectados en una foto.
- **Flujo de foto:** la detección y revisión ocurren antes de navegar al editor 3D. Las imágenes se procesan en el dispositivo; no se afirma que la carga inicial del modelo no requiera conexión.
- **Motivo:** hacer accesible la detección desde el punto de entrada sin eliminar el recorrido con el piso completo ni confundir la detección 2D de objetos con reconstrucción espacial.

## 2026-10-04 �?" Prototipo de piso completo con habitaciones y edición de muros/muebles

- **Atajos y bloqueo:** Q activa Seleccionar y W activa Generar pared. Enter confirma el muro actual y vuelve automáticamente a Seleccionar; Escape descarta el trazo pendiente. En Seleccionar, E alterna el bloqueo del muro o mueble seleccionado. Los elementos bloqueados se representan con trazo discontinuo o icono de candado, y no se pueden mover ni eliminar hasta desbloquearlos. Una pared bloqueada no se subdivide ni se fragmenta al dibujar un muro nuevo que se conecta a ella; la conexión y el nuevo muro sí se crean. Los atajos se ignoran mientras el foco está en campos de texto.
- **Continuidad y cámara:** los segmentos colineales consecutivos con ángulo dentro de una tolerancia de 4° se consolidan en una pared cuando su unión solo tiene dos segmentos incidentes. Se conserva la esquina cuando hay tres o más segmentos conectados. Durante el arrastre de un mueble se desactivan los controles de cámara 3D hasta soltarlo. Si el mueble termina superpuesto al volumen de otro mueble de la habitación, vuelve a su posición anterior.
- **Decisión:** reemplazar la única habitación de ejemplo por un piso de un nivel con living, cocina, dormitorio y baño. Se modelan los límites de cada habitación (`outline`) por separado de los muros físicos (`walls`); cada muro se registra una sola vez y puede referenciar cero habitaciones si aún es un muro abierto, una si es exterior o dos si es compartido. El mobiliario se mantiene asociado a su habitación.
- **Alternativa evaluada:** mantener un único polígono como fuente de geometría; duplicar un muro compartido dentro de cada habitación; fusionar las habitaciones automáticamente al borrar el muro común. Se eligió separar límite espacial y muro editable, evitando duplicados y conservando la forma y pertenencia de los recintos al eliminar un muro compartido.
- **Motivo:** el prototipo de una sola habitación no representaba la escala y relaciones espaciales necesarias para validar un plano residencial. Un piso completo permite revisar la interacción entre habitaciones, los muros compartidos, el mobiliario y la vista 3D con datos representativos antes de conectar persistencia.
- **Resultado:** `packages/shared` define `FloorPlan`, `Room`, `Wall` y `FurnitureItem` junto con el piso de ejemplo. El editor 2D selecciona y elimina muros. El dibujo permite trazar muros abiertos, con ajuste a incrementos de 45° y snapping a esquinas o puntos de muros cercanos. Un trazo abierto solo añade muros físicos; un recinto nuevo aparece al cerrar el trazo volviendo al punto inicial o al conectar ambos extremos con el límite de una habitación existente. En este último caso se divide el recinto anterior para conservar la superficie total sin solapamiento. El editor 3D permite arrastrar muebles sobre XZ, limitando su centro a la caja delimitadora de la habitación; el clic simple conserva la selección de detalles y la cámara queda fija durante el arrastre. Las modificaciones siguen actualizando el estado compartido de `ProjectContext`.
- **Decisión complementaria:** las habitaciones se pueden seleccionar y eliminar individualmente. Al borrar una habitación se quitan sus muebles y se limpian las referencias de sus muros; los segmentos que ya no pertenezcan a otra habitación se eliminan. Deshacer una creación de recinto restaura el estado previo completo, retirando tanto la división como la habitación nueva y manteniendo correcto el contador. Después de eliminar un muro se revisan todas las parejas de habitaciones adyacentes: las que ya no tienen ningún segmento físico en su límite común se fusionan, también si la división previa de otro recinto dejó contornos con vértices duplicados. Si quedan varias fusiones posibles, se intenta primero conservar la habitación de mayor superficie y absorber en ella los recintos menores. Se unen sus contornos y muebles, se actualizan las referencias restantes y el contador baja; la operación también se puede deshacer.
- **Alcance y limitación:** �?oGuardar�?� sigue siendo el indicador local del prototipo; no hay persistencia remota.

## 2026-10-05 �?" Consistencia del alcance y reglas de edición

- **Decisión:** mantener el plano de ejemplo como un piso completo con varios recintos y describir en el mapa del producto las capacidades actuales del editor 2D y 3D, en vez del alcance previo de una habitación única.
- **Reglas de integridad espacial:** una pared bloqueada puede recibir un muro nuevo como unión, pero no puede ser fragmentada para formar esa conexión. Si al soltar un mueble este se superpone en planta con otro de su habitación, se restaura su posición anterior.
- **Documentación de estado:** el video de demostración se mantiene pendiente de realización. El registro de uso de IA incluye la continuación del trabajo del Hito 1 y las verificaciones realmente efectuadas; Narulian debe revisar y poder explicar el material antes de entregarlo.

## 2026-10-01 �?" Referencia normativa para altura de muros

- **Decisión:** usar 2,30 m como altura inicial de los muros del editor 3D y advertir, sin bloquear guardado ni edición, cuando la altura indicada sea menor.
- **Motivo:** ofrecer una referencia básica para recintos habitables sin presentar el prototipo como una herramienta de certificación legal; los requisitos pueden variar por el Plan Regulador Comunal.
- **Fuente:** Ordenanza General de Urbanismo y Construcciones (OGUC), referencia en [modulor.cl/oguc](https://modulor.cl/oguc/).

## 2026-09-29 �?" Estructura inicial del monorepo

- **Decisión:** mantener pnpm y organizar web, API y móvil en `apps/`, con tipos comunes en `packages/shared/`.
- **Alternativas evaluadas:** repositorios separados por plataforma; npm como gestor de paquetes.
- **Motivo:** un único historial facilita la entrega académica y pnpm comparte dependencias sin cambiar el stack ya iniciado.
- **Resultado o incidencia:** el prototipo inicial estaba dentro de una carpeta anidada. Se reubicaron `apps/`, `db/` y `docs/` a la raíz GitHub, preservando sus archivos.
- **Pendiente:** crear PostgreSQL en Azure y agregar los enlaces reales de documentos y demostración.

## 2026-09-29 �?" Prototipo navegable de editores 2D y 3D

- **Decisión:** usar `react-router-dom` para separar onboarding, editor 2D y editor 3D; compartir el plano y el mobiliario entre editores mediante React Context.
- **Alternativas evaluadas:** mantener la demo 3D en el punto de entrada; duplicar el estado de ejemplo por pantalla. Se eligieron pantallas independientes y estado compartido en memoria para que los cambios del plano se reflejen en la vista 3D durante la sesión.
- **Decisión:** construir el lienzo 2D con `react-konva` y ajustar cada segmento a incrementos de 45° (incluidos 0°, 45° y 90°). Cerrar el perímetro haciendo clic a menos de 0,25 m del primer vértice cuando hay al menos tres vértices.
- **Motivo:** el ajuste da una dirección predecible a cada muro y el cierre por proximidad hace posible completar un contorno sin depender de un botón aparte. Las medidas de los segmentos y el área se calculan a partir de los vértices en metros.
- **Decisión:** conservar `react-three-fiber` y `drei` para la escena 3D. Generar un tramo de muro por segmento del perímetro como caja de 2,5 m de alto y 0,14 m de espesor (alto parametrizable en el componente); ofrecer cámara orbital y controles en primera persona.
- **Alternativas evaluadas:** añadir geometrías/activos externos para muebles en el prototipo. Se mantuvieron muebles de ejemplo como cajas para evitar activos adicionales y habilitar selección y edición de color, nota y foto.
- **Resultado o incidencia:** se implementaron tres pantallas navegables, datos de ejemplo y visualización compartida 2D/3D. La compilación de producción y las comprobaciones funcionales en navegador finalizaron correctamente. Vite conserva una advertencia no bloqueante de tamaño del bundle 3D.
- **Alcance y limitación:** los datos viven en estado React durante la sesión; el botón Guardar solo actualiza el indicador de estado. No hay persistencia en backend ni almacenamiento permanente de imágenes en esta fase.
- **Herramientas:** los cambios de código de esta implementación se realizaron con GitHub Copilot en Visual Studio Code.

## 2026-09-29 �?" Revisión de seguridad de dependencias (Hito 1)

**Contexto:** antes de avanzar al Hito 2 (backend real conectado a Postgres), se hizo una
revisión de CVEs conocidos en las dependencias principales del stack, apoyada en
cve.org, nvd.nist.gov y GitHub Security Advisories.

**Hallazgos:**

- **Vite (dev server):** CVE-2026-39363, CVE-2026-39364 y CVE-2026-39365 �?" el WebSocket
  del servidor de desarrollo permitía leer archivos arbitrarios (incluido `.env`)
  saltándose `server.fs.deny`, sin necesitar autenticación. Corregido en Vite 6.4.2 /
  7.3.2 / 8.0.5.
  - **Acción:** verificar versión instalada con `pnpm ls vite --filter web` y
    actualizar si es anterior a esas versiones. El dev server nunca se expone fuera
    de `localhost`.
- **Prisma:** el único CVE histórico relevante (CVE-2021-21414, inyección de comandos
  en `@prisma/sdk`) afectaba una función interna del CLI, no el uso normal del
  cliente, y está corregido desde 2021. Sin CVE abierto actualmente.
  - **Acción:** nunca usar `$queryRawUnsafe` con strings concatenados del usuario;
    usar siempre los métodos parametrizados de Prisma o `$queryRaw` con template
    literals.
- **Cadena de suministro (supply chain):** el riesgo mayor no es un CVE puntual sino
  paquetes transitivos comprometidos o typosquatted, dado el volumen de dependencias
  del monorepo (konva, three, @react-three/fiber, @react-three/drei, etc.).
  - **Acción:** correr `pnpm audit` después de cada instalación nueva; Dependabot
    activado en GitHub (Settings �?' Security �?' Dependabot) para alertas automáticas.
- **Azure Functions:** sin CVE de NVD asociado, pero riesgos de configuración a
  vigilar: `authLevel: "anonymous"` en endpoints que deberían requerir clave, CORS
  abierto con `*` en vez del dominio real, y secretos en `local.settings.json`
  (ya cubierto por `.gitignore` desde la Fase 0).

**Decisión:** se documenta como checklist de seguridad recurrente, a revisar antes de
cada hito �?" no es un cambio de stack, es una práctica que se incorpora al proceso.

## 2026-11-09 �?" Pausa del agregado manual de muebles (Fase 3)

- **Decisión:** mantener `manualFurniture: false` en `apps/web/src/config/features.ts`
  y comprobar esa bandera en los manejadores de interfaz antes de aceptar una inserción
  de origen manual. Las inserciones identificadas explícitamente como provenientes de
  una foto no se bloquean.
- **Alternativas evaluadas:** borrar el código (descartada porque elimina la posibilidad
  de reactivarlo y contradice la conservación de funcionalidades); ocultar solo la
  interfaz (descartada como protección insuficiente frente a llamadas al manejador);
  usar una bandera (elegida para centralizar la pausa sin modificar la función
  `addFurniture` del contexto que utiliza el reconocimiento por foto).
- **Motivo:** la fase requiere pausar, no eliminar, el agregado manual, preservando el
  reconocimiento fotográfico y las demás operaciones del mobiliario.
- **Resultado:** existe una bandera desactivada y los manejadores de interfaz rechazan
  explícitamente las solicitudes etiquetadas como manuales; el flujo fotográfico se
  etiqueta como tal y conserva su llamada al contexto. El botón fotográfico se presenta
  como «Reconocer muebles desde foto».
- **Cómo reactivarlo:** cambiar `manualFurniture` a `true` y volver a exponer o
  implementar la interfaz manual correspondiente. Después de probarla, restaurar la
  bandera a `false` si la pausa debe continuar.
- **Limitaciones:** el diagnóstico de esta fase no encontró botones, catálogos, listas
  arrastrables ni atajos de inserción manual en 2D o 3D. Por tanto, no hay una
  funcionalidad manual existente que reaparezca al cambiar la bandera; la bandera
  guarda el punto de control en los manejadores y cualquier nueva entrada manual debe
  invocarlos con origen `manual`. El estado inicial no requería ocultar controles
  manuales ni desactivar un atajo de inserción.
