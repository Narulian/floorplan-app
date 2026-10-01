# Bitácora de decisiones

## 2026-10-01 — Referencia normativa para altura de muros

- **Decisión:** usar 2,30 m como altura inicial de los muros del editor 3D y advertir, sin bloquear guardado ni edición, cuando la altura indicada sea menor.
- **Motivo:** ofrecer una referencia básica para recintos habitables sin presentar el prototipo como una herramienta de certificación legal; los requisitos pueden variar por el Plan Regulador Comunal.
- **Fuente:** Ordenanza General de Urbanismo y Construcciones (OGUC), referencia en [modulor.cl/oguc](https://modulor.cl/oguc/).

## 2026-09-29 — Estructura inicial del monorepo

- **Decisión:** mantener pnpm y organizar web, API y móvil en `apps/`, con tipos comunes en `packages/shared/`.
- **Alternativas evaluadas:** repositorios separados por plataforma; npm como gestor de paquetes.
- **Motivo:** un único historial facilita la entrega académica y pnpm comparte dependencias sin cambiar el stack ya iniciado.
- **Resultado o incidencia:** el prototipo inicial estaba dentro de una carpeta anidada. Se reubicaron `apps/`, `db/` y `docs/` a la raíz GitHub, preservando sus archivos.
- **Pendiente:** crear PostgreSQL en Azure y agregar los enlaces reales de documentos y demostración.

## 2026-09-29 — Prototipo navegable de editores 2D y 3D

- **Decisión:** usar `react-router-dom` para separar onboarding, editor 2D y editor 3D; compartir el plano y el mobiliario entre editores mediante React Context.
- **Alternativas evaluadas:** mantener la demo 3D en el punto de entrada; duplicar el estado de ejemplo por pantalla. Se eligieron pantallas independientes y estado compartido en memoria para que los cambios del plano se reflejen en la vista 3D durante la sesión.
- **Decisión:** construir el lienzo 2D con `react-konva` y ajustar cada segmento a incrementos de 45° (incluidos 0°, 45° y 90°). Cerrar el perímetro haciendo clic a menos de 0,25 m del primer vértice cuando hay al menos tres vértices.
- **Motivo:** el ajuste da una dirección predecible a cada muro y el cierre por proximidad hace posible completar un contorno sin depender de un botón aparte. Las medidas de los segmentos y el área se calculan a partir de los vértices en metros.
- **Decisión:** conservar `react-three-fiber` y `drei` para la escena 3D. Generar un tramo de muro por segmento del perímetro como caja de 2,5 m de alto y 0,14 m de espesor (alto parametrizable en el componente); ofrecer cámara orbital y controles en primera persona.
- **Alternativas evaluadas:** añadir geometrías/activos externos para muebles en el prototipo. Se mantuvieron muebles de ejemplo como cajas para evitar activos adicionales y habilitar selección y edición de color, nota y foto.
- **Resultado o incidencia:** se implementaron tres pantallas navegables, datos de ejemplo y visualización compartida 2D/3D. La compilación de producción y las comprobaciones funcionales en navegador finalizaron correctamente. Vite conserva una advertencia no bloqueante de tamaño del bundle 3D.
- **Alcance y limitación:** los datos viven en estado React durante la sesión; el botón Guardar solo actualiza el indicador de estado. No hay persistencia en backend ni almacenamiento permanente de imágenes en esta fase.
- **Herramientas:** los cambios de código de esta implementación se realizaron con GitHub Copilot en Visual Studio Code.

## 2026-09-29 — Revisión de seguridad de dependencias (Hito 1)

**Contexto:** antes de avanzar al Hito 2 (backend real conectado a Postgres), se hizo una
revisión de CVEs conocidos en las dependencias principales del stack, apoyada en
cve.org, nvd.nist.gov y GitHub Security Advisories.

**Hallazgos:**

- **Vite (dev server):** CVE-2026-39363, CVE-2026-39364 y CVE-2026-39365 — el WebSocket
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
    activado en GitHub (Settings → Security → Dependabot) para alertas automáticas.
- **Azure Functions:** sin CVE de NVD asociado, pero riesgos de configuración a
  vigilar: `authLevel: "anonymous"` en endpoints que deberían requerir clave, CORS
  abierto con `*` en vez del dominio real, y secretos en `local.settings.json`
  (ya cubierto por `.gitignore` desde la Fase 0).

**Decisión:** se documenta como checklist de seguridad recurrente, a revisar antes de
cada hito — no es un cambio de stack, es una práctica que se incorpora al proceso.