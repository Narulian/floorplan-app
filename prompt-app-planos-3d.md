# Prompt Maestro para Claude Code
## App B2B de Escaneo y Dimensionamiento de Habitaciones en 3D
### Proyecto semestral INGT1003 — Arquitectura de Desarrollo (Móvil y Web), Universidad Mayor

> Cómo usar este archivo: pégalo completo como primer mensaje a Claude Code en la carpeta vacía de tu proyecto. Está escrito para ser portable (no depende de tu máquina específica) y autoexplicativo, así Claude Code puede ejecutar cada fase sin que le agregues contexto adicional.
>
> Nota sobre fechas: la pauta del ramo trae fechas de cierre específicas para cada Hito que, según indicaste, no son las correctas — este documento las omite a propósito y usa solo "Hito 1 / Hito 2 / Hito 3" como referencia. Confirma las fechas reales con tu profesor y ajústalas tú mismo donde corresponda.

**Estado de las decisiones de producto (actualizado):**
- Nombre del proyecto: **por definir** — usar un nombre de paquete genérico (`floorplan-app`) hasta definir uno real.
- Monetización: **fuera de alcance por ahora**. El foco es que la app funcione y dimensione bien.
- Muebles: se ven en 3D como su **silueta/volumen general** (una caja o forma simple con las proporciones correctas), no como un modelo detallado. Al tocar el mueble se abre un panel de detalle donde el usuario puede completar color, texto/nota y una foto.
- Valor central del producto: **dimensionar el hogar una vez escaneado**, con un margen de error aceptado de **±5 cm**.
- Dispositivos de prueba: **Vivo V2332** y **Redmi 9**, ambos Android, sin LiDAR y **confirmado que no tienen Google Play Services for AR disponible** — es decir, sin ARCore en absoluto.
- Seguridad: si el sistema usa cookies (de cualquier tipo), **deben ir siempre encriptadas**.
- Estándar de código: **ningún archivo debería superar ~500 líneas** (520-560 aceptable según el caso); si se supera, dividir en otro archivo.

---

## 0. Investigación previa (para que entiendas el terreno antes de empezar)

**Apps de escaneo (referencia de producto, no de código):**
- **Magicplan** – funciona con cámara + AR incluso sin LiDAR (su versión original medía con un objeto de referencia conocido, como una hoja A4, antes de que el AR fuera confiable). Fuerte en edición post-escaneo.
- **Polycam** – líder en LiDAR + fotogrametría, alta precisión, pensado para diseñadores.
- **RoomPlan (Apple)** – framework de Apple (LiDAR + ARKit) que detecta automáticamente paredes, puertas y ventanas. Solo iOS con LiDAR.

**Editores web 2D→3D open source (referencia de arquitectura, no para copiar código por licencias):**
- `cvdlab/react-planner` – dibujo 2D → navegación 3D con catálogo de objetos.
- `laanlabs/openPlan3D` – editor 2D/3D en el navegador (Three.js) con snapping de paredes y catálogo de muebles.

**Conclusión técnica clave:** no existe un "RoomPlan de Android". Lo más cercano hubiera sido el **ARCore Depth API** de Google (mide profundidad "por movimiento", sin necesitar LiDAR), pero **ya confirmaste que ni el Vivo V2332 ni el Redmi 9 tienen Google Play Services for AR disponible** — así que ARCore queda completamente descartado para el MVP, no solo el Depth API. Esto no es un problema para tu objetivo real (dimensionar con ±5 cm de margen): existen dos caminos sin AR que cumplen de sobra ese margen, y se explican en la sección 3.

**Nota para la Fase 5 (opcional, ver sección 5):** para la idea de generar una base 3D aproximada a partir de fotos, la técnica que sí sirve en paredes lisas y vacías (el caso típico de una casa antes de remodelar) es la **estimación de profundidad monocular** — modelos abiertos como **MiDaS** o **Depth Anything** (licencia MIT), que predicen un mapa de profundidad a partir de una sola foto usando una red ya entrenada. La fotogrametría clásica (comparar puntos en común entre muchas fotos, como usa Polycam) queda descartada para este caso porque necesita textura visual para funcionar bien, y una pared blanca lisa casi no tiene ninguna.

---

## 1. Contexto académico: cómo encaja este proyecto en el ramo

Revisé la pauta de INGT1003 (Arquitectura de Desarrollo Móvil y Web) y el proyecto tiene una estructura que conviene calzar con las fases técnicas de este documento, para no construir de más ni de menos en cada etapa.

**Reglas duras del ramo que afectan directamente cómo se construye esto (independiente de fechas):**
- **Repositorio en GitHub desde el día uno**, con todos los integrantes del equipo como colaboradores y el docente con acceso de lectura. Sin repositorio, el hito se considera no entregado.
- **Estructura mínima de repositorio exigida**: `README.md` en la raíz (nombre del proyecto, promesa en una frase, integrantes con su usuario de GitHub, instrucciones de instalación, enlaces a documentos y video), carpeta `docs/` (PDFs, diagramas), carpeta `db/` (modelo de datos + script de creación), código organizado por capas, `.gitignore` que excluya dependencias y archivos de entorno, y `.env.example` con variables de ejemplo sin datos reales. **Esto calza exactamente con la nota de portabilidad que ya tenías en este documento** — no es trabajo extra, es formalizar lo que ya ibas a hacer.
- **Uso de IA permitido pero declarado**: como vas a usar Claude Code (y GitHub Copilot), el ramo exige un anexo que diga qué herramienta se usó, en qué parte del trabajo, y cómo se verificó el resultado. Además, cualquier integrante debe poder explicar cualquier parte del código entregado — el estándar de máximo ~500 líneas por archivo que ya definiste ayuda directamente aquí, porque un archivo corto y enfocado es mucho más fácil de explicar que uno gigante.
- **Ley 21.719 de protección de datos personales**: si el sistema llega a manejar cuentas de usuario (login de corredores/diseñadores), la documentación final debe declarar qué datos personales trata, para qué, y qué medidas técnicas se aplicaron (esto conecta con el requisito de cookies encriptadas que ya definiste). En las evaluaciones y en el repositorio **nunca se cargan datos reales de personas**, siempre datos ficticios de prueba.
- **Retrasos**: hasta un día hábil de atraso descuenta puntos del hito; más de un día hábil, el hito no se recibe. Esto es una razón más para cerrar el alcance de cada fase con margen, no al límite.

**Cómo se mapean las Fases técnicas (sección 5) a los tres Hitos del ramo:**

| Hito del ramo | Qué exige la pauta | Qué Fases técnicas de este documento lo cubren |
|---|---|---|
| **Hito 1** — la propuesta que se vende | Prototipo navegable (mínimo 3 pantallas clicables, con datos de ejemplo, sin necesidad de backend real todavía), mapa del producto, diagrama de arquitectura cliente-servidor-capas, comparación justificada de lenguajes/frameworks, documento tipo propuesta comercial | **Fase 0** (setup) + un adelanto de **Fase 1** limitado a la interfaz del editor 2D/3D navegable con datos de ejemplo (sin persistencia real todavía) |
| **Hito 2** — el motor que sostiene la promesa | Backend/API funcionando con demostración en vivo (crear, leer, actualizar, borrar sobre datos reales), tabla de la API (rutas, verbos, parámetros, códigos de estado), modelo de datos + script de creación, separación de capas, credenciales fuera del código | **Fase 2** completa (base de datos y backend) + conexión real del editor de la Fase 1 a ese backend |
| **Hito 3** — el producto que funciona | Frontend conectado al backend real, el dato sobrevive a recargar, validación cliente y servidor, estados de carga/vacío/error, instalación reproducible o desplegado, manual de uso, video de 2 minutos, anexo de uso de IA, anexo de datos personales | **Fase 1** terminada + **Fase 3** (al menos el modo manual asistido) + **Fase 4** (deploy) |
| Fuera del ramo | — | **Fase 5** (base 3D desde fotos) queda completamente fuera de alcance del semestre — es demasiado ambiciosa para el tiempo de un hito y no aporta puntos de rúbrica adicionales; considérala solo si el equipo termina todo con tiempo de sobra |

Con esto, el prototipo del Hito 1 **no necesita todavía** el backend real ni la medición funcionando de verdad — puede usar datos de ejemplo "hardcodeados" en el editor 2D/3D, siempre que se vea y se navegue como el producto real. Eso alivia bastante la primera entrega.

**Piezas de la pauta que faltaban cubrir en la primera versión de este documento:**

- **Decisión monolito o distribuido (Hito 2, criterio A3/8 puntos):** con Azure Functions se puede armar de dos formas muy distintas. La recomendación para un equipo de una asignatura de un semestre es **un solo Function App con todas las rutas adentro** (un único código, un único despliegue) — eso es arquitectónicamente un **monolito**, aunque corra sobre infraestructura serverless. La alternativa descartada es una función de Azure por cada recurso (microservicios), que se ve "más moderno" pero multiplica la complejidad de despliegue y coordinación entre integrantes sin necesidad real, dado el tamaño del equipo y el plazo. Esa es literalmente la comparación que pide el criterio: postura + carga esperada + tamaño del equipo + costo de operación + complejidad de despliegue.
- **Arquitectura en capas de verdad, no solo carpetas (Hito 2 B3 / Hito 3 A2):** la regla que hay que hacer cumplir desde el primer archivo es que el controlador/ruta NUNCA contiene lógica de negocio ni consultas a la base de datos, y la capa de datos NUNCA se llama directamente desde la ruta — siempre pasa por la capa de negocio. Es el error más común que menciona la pauta ("tres carpetas con toda la lógica dentro del controlador no es arquitectura en capas").
- **Bitácora de decisiones (Hito 2 B1, Hito 3 B2):** hay que llevar un archivo vivo `docs/bitacora-decisiones.md` desde la Fase 0, no escribirlo al final. Cada entrada: fecha, decisión tomada, alternativas evaluadas, motivo, y qué salió mal si algo salió mal. Sin esto, el criterio de trazabilidad con el Hito 1 y el de evolución de decisiones del Hito 3 quedan en el nivel más bajo por más que el código esté bien.
- **Anexo de uso de IA como archivo real, no como recuerdo (Hito 3 B5, 6 puntos):** como vas a usar Claude Code intensivamente, conviene llevar `docs/uso-ia.md` desde la Fase 0, con una entrada corta por fase: qué se le pidió a la IA, qué generó, y qué se verificó a mano antes de aceptarlo. Declarar esto al final del semestre de memoria es mucho más difícil y más débil que la rúbrica exige.
- **Autenticación + Ley 21.719 (Hito 3 B5, y conecta con las cookies encriptadas que ya definiste):** el sistema va a manejar cuentas de usuario (para asociar proyectos a cada corredor/diseñador), así que sí hay datos personales de verdad que declarar. Medidas mínimas exigibles: contraseñas nunca en texto plano (hash con bcrypt o argon2), control de acceso por sesión (la cookie encriptada que ya pediste), registro de accesos básico, y un endpoint o flujo para que el usuario pueda pedir que se eliminen sus datos. Documentar esto en la sección final es lo que pide el Anexo D del ramo.
- **Versionado de la API (Hito 2 B2, dentro del diseño REST):** todas las rutas bajo un prefijo `/api/v1/...` desde el día uno, aunque nunca llegues a una v2 — es el criterio de "versionado" que pide la tabla de la API para el nivel destacado.
- **Reglas de trabajo en el repositorio (afecta el factor individual de cada integrante, no solo la nota grupal):** una rama por funcionalidad, confirmaciones pequeñas y frecuentes (no una carga masiva al final), y cada integrante trabajando con su propia cuenta de GitHub desde el día uno — el historial es la evidencia que se usa para calcular el factor individual de cada persona.
- **Comparación de alternativas para el documento del Hito 1 (criterio B4, 10 puntos):** la pauta pide comparar al menos dos candidatos con criterios propios, no solo justificar lo elegido. Como ayuda para redactar esa sección del documento (esto no es código, es para el informe):

| Decisión | Elegido | Alternativa descartada | Criterios propios | Desventaja asumida |
|---|---|---|---|---|
| Framework frontend | React + Vite | Vue 3 | curva de aprendizaje del equipo, tamaño de comunidad, compatibilidad con react-three-fiber para el 3D | ecosistema de React es más grande pero también más disperso que el de Vue |
| Backend | Node/TypeScript + Azure Functions | Python/Django | mismo lenguaje que el frontend (menos context-switching para un equipo de 4-5), costo cero vía beneficios Azure | Django tiene un panel de administración incluido que Node no regala gratis, hay que construirlo |
| Base de datos | PostgreSQL | MongoDB | los datos del proyecto (paredes, objetos, relaciones) son altamente relacionales, y Postgres viene gratis en Azure for Students | Mongo sería más flexible si el modelo de datos cambiara mucho, pero no es el caso aquí |

**Recordatorio del gate que más duele:** si el proyecto no compila o el servicio no levanta con las instrucciones entregadas en el Hito 2 o el Hito 3, el bloque de presentación completo queda topado en 20 de 50 puntos, sin importar cuánto haya avanzado el resto. Por eso "que funcione" sigue siendo la prioridad número uno en cada fase, por encima de agregar features nuevas.

---

## 2. Stack técnico recomendado (mapeado a tus beneficios UMayor)

| Necesidad | Herramienta recomendada | Por qué (de tu archivo de beneficios) |
|---|---|---|
| Editor web 2D/3D | React + TypeScript + Vite + **react-three-fiber** (Three.js) | Se edita cómodo en **JetBrains WebStorm** (Educational Pack) |
| Dibujo 2D de paredes | Canvas nativo o **Konva.js** | Liviano, sin costo |
| Base de datos | **Azure Database for PostgreSQL** (servidor flexible B1MS, 32GB, gratis 12 meses) | Ya la tienes gratis vía Azure for Students; ORM con Prisma o Drizzle |
| Almacenamiento de fotos/metadata de muebles | **Azure Blob Storage** (5GB, gratis 12 meses) | Fotos que el usuario adjunta a cada mueble, no modelos 3D pesados (ver sección 4) |
| Hosting del editor web | **Azure Static Web Apps** (gratis **permanente**) | A diferencia del Blob Storage, este beneficio no expira |
| API / backend serverless | **Azure Functions** (1M solicitudes/mes, gratis **permanente**) | Mejor que Azure App Service free tier (solo 1h de cómputo/día) |
| Medición Android | Modo manual asistido (huincha + entrada de medidas en el editor 2D) como método principal; foto + objeto de referencia como complemento | Tus dos equipos no tienen ARCore disponible (ver sección 3) |
| App móvil | **Expo** (React Native) | Un solo código para iOS y Android a futuro |
| Autenticación / cookies | Sesión con **cookie firmada y encriptada** (ej. `iron-session` o JWT cifrado, nunca texto plano) | Requisito explícito de seguridad, y conecta con el anexo de datos personales del ramo |
| Control de versiones / CI-CD | GitHub (repos privados) + GitHub Copilot for Students + Azure DevOps | Copilot como asistente dentro del IDE, complementario a Claude Code — recuerda declarar ambos en el anexo de uso de IA |
| IDE | **JetBrains WebStorm** | Incluido en tu JetBrains Educational Pack |
| *(Fase 5, opcional, fuera del ramo)* Reconocimiento de tipo de mueble en fotos | **Azure Custom Vision** | Incluido en tus beneficios; pre-clasifica la categoría al subir una foto |
| *(Fase 5, opcional, fuera del ramo)* Base 3D aproximada desde fotos | **MiDaS / Depth Anything** (modelos abiertos, MIT) corriendo en **Azure Container Apps** (180.000 seg. vCPU/mes, gratis permanente) | Necesita un microservicio en Python aparte del resto del stack (TS/JS) |

Nota de portabilidad: todo corre igual en tu notebook, en un servidor Azure, o en la nube de otro alumno — no hay rutas ni claves hardcodeadas. Las credenciales van siempre en variables de entorno (`.env`, nunca commiteado). Esta misma nota es, en la práctica, el requisito de `.env.example` que pide el ramo (sección 1).

---

## 3. Cómo se mide sin AR (confirmado: tus dos equipos no tienen ARCore)

Sin Depth API ni RoomPlan disponibles, quedan dos caminos que igual cumplen tu margen de ±5 cm — y de hecho el primero lo supera con creces. Recomiendo construir ambos, pero el primero es el método principal del MVP:

**Método principal — medición manual asistida (el más confiable, el más simple de construir):**
El usuario mide cada pared con una huincha/cinta métrica común (o un medidor láser si tiene uno, son baratos y dan +/- unos milímetros de error) y escribe el largo mientras dibuja esa pared en el mismo editor 2D de la Fase 1. La app dibuja la línea a la longitud exacta que el usuario indicó y va cerrando el polígono de la habitación en tiempo real, mostrando el área resultante. No requiere visión computacional ni sensores especiales — funciona en cualquier teléfono, incluidos tus dos equipos, y la precisión depende solo de qué tan bien mida la persona con la huincha (muy por debajo de tu margen de ±5 cm). Es, en esencia, reutilizar el editor de la Fase 1 como "modo de captura en terreno".

**Método secundario — foto con objeto de referencia (opcional, más "automático" pero menos preciso):**
El mismo truco que usaba Magicplan antes del AR moderno: el usuario apoya un objeto de tamaño conocido (una hoja carta/A4, o una regla) en el suelo dentro del encuadre de la foto, y la app usa ese objeto como escala para calcular las demás distancias en la imagen. Es más rápido de usar en terreno, pero la precisión depende del ángulo de la foto y puede acercarse al límite de tus ±5 cm si la foto no está bien encuadrada — por eso lo dejo como complemento, no como método único.

**A futuro:** si en algún momento consigues o accedes a un equipo con Google Play Services for AR y Depth API (o un iPhone con LiDAR para RoomPlan), se puede agregar un tercer modo más automático sin tocar el editor 2D ni el backend — la arquitectura de la Fase 3 ya lo deja preparado (ver sección 5).

---

## 4. Cómo se ven los muebles (silueta general + detalle al tocar)

Como pediste, el objetivo NO es un catálogo de modelos 3D detallados. Cada mueble se representa como una **forma simple** (una caja o prisma con el ancho/largo/alto real de la categoría — ej. una cama mide aprox. 1.4m x 1.9m x 0.5m) para que el usuario vea de inmediato cuánto espacio ocupa en la habitación. Al tocar la forma en el editor 3D se abre un panel lateral donde el usuario completa:
- Color (selector de color, se aplica como color sólido a la forma).
- Texto/nota libre (ej. "silla de la abuela, revisar si cabe por la puerta").
- Una foto (se sube a Azure Blob Storage y se muestra como miniatura en el panel de detalle).

Categorías iniciales del catálogo (genéricas, sin marca ni modelo): mesa, silla, armario, cama, horno, refrigerador, sofá, alfombra, inodoro, lavamanos, puerta, ventana.

---

## 5. Fases de desarrollo completas (mapeadas a los Hitos en la sección 1)

**Fase 0 — Setup (2-3 días, agregada) · cubre parte del Hito 1:**
- Repo en GitHub con la estructura exigida por el ramo (`README.md`, `docs/`, `db/`, `.gitignore`, `.env.example`), todos los integrantes como colaboradores, docente con acceso de lectura desde el día uno.
- Proyecto Vite + React + TS, cuenta Azure for Students activada, proyecto Postgres creado, esqueleto de carpetas (`/web`, `/mobile`, `/shared`).
- Crear desde ya `docs/bitacora-decisiones.md` y `docs/uso-ia.md` (vacíos con su plantilla), para ir llenándolos en cada fase en vez de reconstruirlos de memoria al final.

**Fase 1 — Motor Web 2D/3D (2 semanas) · el prototipo navegable es para el Hito 1, la versión conectada a datos reales cierra en el Hito 3:**
- Editor 2D: dibujar líneas (paredes) con snapping a grilla y ángulos de 0°/45°/90°, detección automática de habitaciones cerradas, y **cotas siempre visibles**: largo de cada pared y área de cada habitación en m².
- Transformación 2D→3D: extruir cada segmento de pared en un muro 3D ajustable, render con react-three-fiber, cámara orbital y modo "primera persona".
- Para el Hito 1 basta con datos de ejemplo (sin conectar a la base de datos todavía); la conexión real al backend se hace después de la Fase 2, como parte del cierre del Hito 3.

**Fase 2 — Base de Datos y Muebles (1 semana) · cubre el Hito 2:**
- Esquema: `proyectos`, `plantas`, `paredes` (puntos, grosor, alto), `objetos` (categoría, posición, rotación, escala, color, nota, foto_url), `usuarios` (con contraseña hasheada, nunca en texto plano).
- Formas 3D genéricas por categoría (cajas con proporciones reales, no modelos detallados) y el panel de detalle al tocar (sección 4).
- Autenticación básica (email/contraseña) para asociar proyectos a cada usuario, con sesión vía cookie encriptada — esto es lo que hace reales los datos personales que hay que declarar en el Anexo D del Hito 3.
- Todas las rutas bajo `/api/v1/...` desde el día uno (criterio de versionado del Hito 2).
- Documentar la tabla de la API (rutas, verbos, parámetros, cuerpo de ejemplo, códigos de estado) — es un entregable explícito del Hito 2.
- Estructura de carpetas en capas real: rutas/controladores → lógica de negocio → acceso a datos, sin que ninguna capa se salte a la siguiente.

**Fase 3 — App Móvil (1-1.5 semanas) · cubre parte del Hito 3:**
- Método principal: modo manual asistido — reutiliza el editor 2D de la Fase 1 en el celular, con entrada de medidas tomadas con huincha mientras se recorre la habitación.
- Método secundario: foto + objeto de referencia conocido para calcular escala (sección 3).
- Arquitectura preparada para agregar un tercer modo (Depth API o RoomPlan) el día que haya un dispositivo compatible, sin tocar el editor 2D ni el backend.
- Sincronización de proyectos con la misma base Postgres del editor web.

**Fase 4 — Deploy y beta cerrada (3-5 días, agregada) · cierra el Hito 3:**
- Web en Azure Static Web Apps, API en Azure Functions, app Android distribuida por APK directo o pruebas internas de Play Console.
- Onboarding de 3 pasos máximo.
- Manual de uso e instalación (requisitos, pasos, datos de prueba, fallas frecuentes) y preparación del video de 2 minutos — ambos entregables explícitos del Hito 3.

**Fase 5 — Base 3D desde fotos (OPCIONAL, fuera de alcance del ramo, post-MVP, 2-3 semanas):**
No forma parte de ningún Hito y no suma puntos de rúbrica — se retoma solo si el equipo termina las fases anteriores con tiempo de sobra, o después de terminado el semestre. Tiene dos partes independientes, se puede construir una sin la otra:
- **5a — Reconocimiento de categoría de mueble:** al subir una foto de un mueble, un modelo de Azure Custom Vision sugiere la categoría (cama, silla, etc.) para pre-llenar el catálogo, en vez de que el usuario la elija a mano. La parte más simple de las dos.
- **5b — Textura/relieve aproximado del ambiente:** por cada pared ya medida manualmente, se toma una foto y se le corre un modelo de estimación de profundidad monocular (MiDaS o Depth Anything, código abierto) en un microservicio Python sobre Azure Container Apps. El mapa de profundidad resultante se calibra con la medida real de esa pared (ya ingresada en la Fase 3) y se usa para generar una malla texturizada que reemplaza el plano genérico de esa pared en el visor 3D — la habitación se ve como la foto real, no como cajas vacías. Importante: esto NUNCA reemplaza la medición manual como fuente de verdad de las dimensiones; es una mejora visual/de percepción de calidad, no de precisión.

---

## 6. El prompt para pegar en Claude Code

```
Actúa como un ingeniero de software senior full-stack especializado en aplicaciones web 3D
(Three.js/React) y apps móviles (Expo/React Native).

CONTEXTO DEL PRODUCTO
Estoy construyendo una app B2B para diseñadores de interiores y corredores de propiedades,
como proyecto semestral de un ramo universitario de arquitectura de desarrollo web y móvil.
El valor central es DIMENSIONAR una habitación: el usuario la mide con el celular y la app
genera un plano editable en 2D con medidas reales visibles (margen de error aceptable: ±5 cm),
que se transforma en un modelo 3D navegable en la web. Los muebles se representan como formas
simples (cajas con las proporciones reales de la categoría, no modelos detallados); al tocar
un mueble se abre un panel donde el usuario le asigna color, una nota de texto y una foto.
La monetización queda fuera de alcance por ahora. El nombre del proyecto no está definido;
usa un nombre de paquete genérico ("floorplan-app") hasta que te indique uno real.

CONTEXTO ACADÉMICO (importante para cómo organizas el trabajo)
El proyecto se entrega en tres hitos acumulativos:
- Hito 1: solo necesito un prototipo navegable (mínimo 3 pantallas con clic, datos de ejemplo
  sin backend real todavía), un mapa del producto y un diagrama de arquitectura cliente-servidor
  por capas.
- Hito 2: el backend/API tiene que funcionar de verdad, con demostración en vivo de crear, leer,
  actualizar y borrar datos reales, más una tabla documentada de la API (rutas, verbos,
  parámetros, códigos de estado) y el modelo de datos con su script de creación.
- Hito 3: todo integrado y funcionando de punta a punta, el dato sobrevive a recargar la
  página, validación en cliente y servidor, estados de carga/vacío/error visibles, manual de
  uso e instalación, y debe poder instalarse en un equipo limpio siguiendo solo el README.
Estructura el repositorio desde el principio así: README.md en la raíz (nombre del proyecto,
promesa en una frase, integrantes, instrucciones de instalación, enlaces a documentos/video),
carpeta docs/ (PDFs, diagramas, más docs/bitacora-decisiones.md y docs/uso-ia.md como archivos
vivos que vamos completando en cada fase, no al final), carpeta db/ (modelo de datos + script
de creación), código organizado por capas, .gitignore que excluya dependencias y archivos de
entorno, y .env.example con variables de ejemplo sin datos reales.

ARQUITECTURA MONOLÍTICA (decisión ya tomada, no la cuestiones)
Un solo Azure Function App con todas las rutas adentro bajo el prefijo /api/v1/..., no una
función separada por recurso. Es la decisión correcta para un equipo de una asignatura de un
semestre: un solo despliegue, sin la complejidad de coordinar microservicios sin necesidad real.

CAPAS ESTRICTAS (no negociable, es un criterio de evaluación explícito)
Ruta/controlador → lógica de negocio → acceso a datos, en ese orden, siempre. El controlador
NUNCA contiene lógica de negocio ni hace consultas directas a la base de datos; la lógica de
negocio NUNCA se salta y llama a la base de datos sin pasar por la capa de acceso a datos. Si
alguna vez tienes que elegir entre "más rápido de escribir" y "respetar esta separación",
respeta la separación: es uno de los criterios que más pesa en la evaluación del proyecto.

AUTENTICACIÓN Y DATOS PERSONALES (Ley 21.719, Anexo D del ramo)
El sistema maneja cuentas de usuario reales (email/contraseña) para asociar proyectos a cada
persona. Contraseñas siempre hasheadas (bcrypt o argon2), nunca en texto plano. Sesión vía
cookie encriptada (ver REQUISITOS DE SEGURIDAD). Incluye un flujo o endpoint para que el
usuario pueda pedir la eliminación de sus datos.

DISPOSITIVOS DE PRUEBA
Vivo V2332 y Redmi 9, ambos Android, confirmado que NO tienen Google Play Services for AR
disponible (sin ARCore). Por lo tanto NO construyas nada que dependa de ARCore/Depth API para
el MVP. El método principal de medición es manual asistido: el usuario mide cada pared con
una huincha y escribe la longitud mientras dibuja esa pared en el editor 2D (el mismo
componente de la Fase 1, reutilizado en la app móvil), cerrando el polígono de la habitación
en tiempo real. Como complemento opcional, agrega un modo de foto + objeto de referencia de
tamaño conocido (hoja carta/A4 o regla) para calcular escala en la imagen. Deja la arquitectura
preparada (sin sobre-ingeniería) para poder agregar más adelante un modo automático con
ARCore Depth API o RoomPlan si en el futuro hay un dispositivo compatible, sin tener que
rehacer el editor 2D ni el backend.

REFERENCIAS DE PRODUCTO (no copiar código, solo inspirarse en el concepto):
- react-planner (cvdlab) y openPlan3D (laanlabs): editor 2D→3D con snapping de paredes.
- Magicplan (su modo original, pre-AR): medición manual y por objeto de referencia.

STACK OBLIGATORIO
- Web: React + TypeScript + Vite + react-three-fiber (Three.js) + Konva.js o canvas nativo
  para el modo 2D.
- Backend: Azure Functions (Node/TypeScript) + Prisma como ORM.
- Base de datos: PostgreSQL (Azure Database for PostgreSQL flexible server).
- Almacenamiento de fotos adjuntas a muebles: Azure Blob Storage.
- Móvil: Expo (React Native + TypeScript).
- Todas las credenciales van en variables de entorno, nunca hardcodeadas. El proyecto debe
  poder clonarse y correr en cualquier máquina con solo copiar un .env.example.

REQUISITOS DE SEGURIDAD (no negociables)
- Si el sistema usa cookies de cualquier tipo (sesión, preferencias, etc.), su contenido debe
  ir siempre encriptado (ej. iron-session o un JWT cifrado), nunca en texto plano, y con los
  flags httpOnly, secure y sameSite configurados.
- No expongas nunca claves ni secretos en el código fuente ni en el cliente.
- Nunca uses datos personales reales en datos de prueba, seeds o ejemplos: todo dato de
  usuario/cliente de ejemplo debe ser ficticio.

ESTÁNDAR DE CÓDIGO (no negociable)
- Ningún archivo debe superar ~500 líneas de código. Un margen de 520-560 es aceptable en
  casos puntuales, pero si un archivo va a crecer más allá de eso, divídelo en módulos más
  pequeños (por responsabilidad, no arbitrariamente) antes de seguir agregando código ahí.
  Esto también es un requisito académico: cualquier integrante del equipo debe poder explicar
  cualquier archivo, y un archivo corto y enfocado es mucho más fácil de explicar que uno largo.

REQUISITO NO NEGOCIABLE DE UX
El software tiene que ser intuitivo y rápido de aprender para alguien sin experiencia técnica
(un corredor de propiedades, no un arquitecto). Onboarding de máximo 3 pasos. Las medidas
(largo de pared, área de habitación en m²) deben estar siempre visibles en el editor, no
escondidas en un menú. Cada acción del editor 2D/3D debe tener alternativa por atajo de
teclado Y por clic, con tooltips visibles la primera vez.

TRABAJEMOS POR FASES, ALINEADAS A LOS HITOS DEL RAMO. No avances a la siguiente fase sin que
yo confirme que la anterior funciona. En cada fase:
1. Proponme la estructura de carpetas y archivos antes de crear nada.
2. Explícame en una frase simple qué hace cada pieza nueva (voy aprendiendo mientras construimos,
   y además debo poder explicar cualquier parte si me preguntan en la defensa).
3. Después de escribir el código, dime cómo probarlo localmente, incluyendo cómo probarlo en
   mi Android físico (Vivo V2332 o Redmi 9) cuando la funcionalidad dependa de cámara o de
   entrada de datos en terreno.
4. Al cerrar cada fase, recuérdame qué archivos de docs/ o db/ me faltan para que ese avance
   cuente como entregable completo del hito correspondiente, y ayúdame a agregar la entrada
   correspondiente a docs/bitacora-decisiones.md (qué se decidió, alternativas, motivo) y a
   docs/uso-ia.md (qué te pedí, qué generaste, qué verifiqué a mano) antes de pasar a la
   siguiente fase — no al final del semestre.
5. Recuérdame el gate crítico: si el proyecto no compila o el servicio no levanta con las
   instrucciones del README, la presentación queda topada en 20 de 50 puntos en el Hito 2 o el
   Hito 3. Nunca avances funcionalidad nueva dejando el proyecto en un estado que no corre.

FASE 0 — Setup del monorepo (web + mobile + paquete compartido de tipos) con la estructura de
         repositorio exigida (README.md, docs/, db/, .gitignore, .env.example). [Hito 1]
FASE 1 — Editor 2D de paredes con snapping, cotas visibles (largo/área) y extrusión automática
         a muros 3D ajustables. Para el Hito 1 puede usar datos de ejemplo sin backend real;
         se conecta al backend real después de la Fase 2, como parte del Hito 3. [Hito 1 → Hito 3]
FASE 2 — Modelo de datos en Postgres (proyectos, plantas, paredes, objetos con color/nota/foto)
         + formas genéricas por categoría (mesa, silla, armario, cama, horno, refrigerador,
         sofá, alfombra, inodoro, lavamanos, puerta, ventana) y su panel de detalle al tocar,
         con la API documentada (rutas, verbos, parámetros, códigos de estado). [Hito 2]
FASE 3 — App Expo con el modo de medición manual asistido (editor 2D reutilizado en el
         celular, entrada de medidas con huincha) como método principal, y foto + objeto de
         referencia como complemento opcional, sincronizada con el editor web vía el mismo
         backend. [Hito 3]
FASE 4 — Deploy: web en Azure Static Web Apps, API en Azure Functions, app Android en
         distribución de pruebas (APK directo / Play Console interno), más manual de uso e
         instalación. [Hito 3]

FASE 5 (OPCIONAL, FUERA DE ALCANCE DEL RAMO — NO LA CONSTRUYAS TODAVÍA, solo queda
documentada para más adelante): Generar una base 3D aproximada a partir de fotos, en dos
partes independientes: (a) reconocimiento de categoría de mueble en fotos con Azure Custom
Vision, y (b) textura/relieve aproximado de cada pared usando un modelo de estimación de
profundidad monocular (MiDaS o Depth Anything) corriendo en un microservicio Python sobre
Azure Container Apps, calibrado con las medidas reales ya ingresadas en la Fase 3. No avances
a esta fase hasta que yo lo pida explícitamente, incluso si terminas antes de tiempo las
fases anteriores.

Empecemos por la Fase 0. Antes de escribir código, hazme las preguntas que necesites para
no asumir nada (si ya tengo cuenta Azure creada, si prefiero npm/pnpm, cuántos integrantes
tiene el equipo y sus usuarios de GitHub para el README, etc.). Recuérdame además trabajar
con ramas por funcionalidad y confirmaciones pequeñas y frecuentes en vez de cargas masivas
al final — el historial del repositorio es la evidencia que usa el docente para calificar el
aporte individual de cada integrante del equipo.
```

---

## 7. Lo que todavía te conviene decidir

- Si el catálogo de 12 categorías alcanza o quieres agregar más (ej. "escritorio", "estantería").
- Si quieres construir el método secundario (foto + objeto de referencia) ya en el MVP o dejarlo para después de validar que el modo manual asistido funciona bien en terreno.
- Cuándo retomar la Fase 5 — recomiendo esperar a tener el MVP (Fases 1-4) probado con usuarios reales antes de invertir 2-3 semanas ahí, y en todo caso después del cierre del ramo.
- Cuántos son en el equipo y quién toma cada rol (coordinador, responsable de documento, de prototipo, de repositorio) — la pauta lo pide desde el Hito 1 y afecta directamente cómo armas el README.
- Quién redacta el documento de propuesta del Hito 1 (tapa, índice, evidencia del problema con cifras citadas) — es trabajo de documento, no de código, y conviene repartirlo pronto porque tiene su propia carga de tiempo aparte de la programación.