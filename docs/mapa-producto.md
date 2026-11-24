# Mapa del producto — Floorplan Studio

## Propuesta de valor

Floorplan Studio permite a una inmobiliaria publicar la planta de una propiedad en 3D y compartirla con un comprador que no puede visitarla, mediante un enlace público de solo lectura que se recorre desde el celular o el computador sin instalar aplicaciones ni crear cuentas.

## Personas objetivo

| Persona | Necesidad principal | Cómo la resuelve la app |
|---|---|---|
| Usuario de la inmobiliaria (cliente principal) | Armar, adaptar y compartir rápidamente la planta de una propiedad en venta o arriendo sin usar software CAD complejo | Elige una tipología predefinida o dibuja el plano en 2D, lo amuebla (manualmente o desde fotos por habitación), lo guarda en la nube y genera un enlace público |
| Comprador / arrendatario (usuario final del visor) | Recorrer y comprender la distribución real de una vivienda cuando no puede visitarla presencialmente | Abre el enlace compartido `/ver/:token` en el navegador de su celular o computador y recorre el modelo 3D en vista orbital o primera persona con controles táctiles |

## Recorrido del usuario

```mermaid
flowchart TB
    A["Ingreso / Registro"] --> B["Inicio (Gestor de proyectos)"]
    B --> C["Tutorial interactivo"]
    B --> D["Empezar"]
    D --> E["Tipologías: Depto Estudio,<br/>Depto 2D+2B, Hogar genérico"]
    D --> F["Canvas en blanco"]
    E --> G["Editor 2D"]
    F --> G
    G <--> H["Vista 3D<br/>(Orbital y Primera persona)"]
    G --> I["Detalle de habitación:<br/>Reconocer muebles desde foto"]
    H --> J["Modo presentación"]
    G --> K["Compartir proyecto"]
    H --> K
    K --> L["Enlace público /ver/:token<br/>(Visor 3D solo lectura en móvil/PC)"]
```

## Pantallas del producto

1. **Acceso y Registro** — autenticación con correo y contraseña mediante cookie `HttpOnly`. Incluye modo de prueba local sin backend (`VITE_AUTH_MODE=test`).
2. **Inicio (Gestor de proyectos)** — lista los proyectos guardados en la nube del usuario con opciones para abrir, renombrar, duplicar como Piso 2, eliminar, compartir o importar proyectos antiguos guardados localmente. Presenta los accesos directos a **Tutorial** y **Empezar**.
3. **Tutorial** — modal interactivo integrado que guía sobre los controles, atajos y flujo de trabajo de los editores.
4. **Empezar** — ofrece cuatro puntos de partida: **Depto Estudio**, **Depto 2D + 2B**, **Hogar genérico** y **Canvas en blanco**. Si existen cambios sin guardar en el proyecto activo, solicita confirmación antes de reemplazarlo.
5. **Editor 2D** — permite trazar muros con ajuste angular a 45° y snapping a vértices, dividir y fusionar recintos automáticamente, visualizar cotas dinámicas en metros y superficies, mover muebles dentro de su recinto, personalizar colores de muros, suelos y muebles, estandarizar superficies y consultar el panel «RESUMEN».
6. **Reconocimiento desde foto por habitación** — desde el panel de detalle de cualquier recinto, analiza una foto mediante el modelo local COCO-SSD en el navegador (o Gemini Flash si está habilitado en el servidor), permite muestrear colores de pared y suelo (1 a 3 puntos) y ubica los muebles detectados dentro del contorno disponible sin superponerlos.
7. **Vista 3D y Modo Presentación** — renderiza el plano en 3D con altura de muros configurable, etiquetas de habitación visibles/ocultables, vista **Orbital**, recorrido en **Primera persona** (teclado/mouse en PC y joystick virtual táctil en móvil) y **Modo presentación** limpio para videollamadas.
8. **Atajos, bloqueo e historial unificado** — `Q` selecciona, `W` dibuja muros, `E` bloquea/desbloquea muebles, paredes o suelos, `Enter` confirma y `Esc` cancela o sale de vista limpia. Deshacer y rehacer operan de forma sincronizada entre 2D y 3D.
9. **Visor público (`/ver/:token`)** — ruta de solo lectura sin inicio de sesión ni cookies que permite a cualquier comprador recorrer la última versión guardada del proyecto desde su celular o computador.

Las vistas comparten el estado del plano y el historial en memoria mediante `ProjectContext`, sincronizado con la API REST y base de datos MySQL mediante autoguardado confirmado por el servidor.

## Alcance por hito

| Hito | Qué entra | Qué NO entra todavía |
|---|---|---|
| Hito 1 | Prototipo navegable con datos de ejemplo, piso con varias habitaciones, editores 2D y 3D, operaciones de muros y recintos, detección de muebles desde foto, documentación de producto y arquitectura | Backend conectado, base de datos persistente, autenticación y despliegue de producción |
| Hito 2 | Backend monolítico en capas (Azure Functions), modelo de datos en MySQL con Prisma, autenticación con cookies `HttpOnly`, CRUD de proyectos/planos y enlaces compartidos | Integración de producción con todos los clientes |
| Hito 3 | Web integrada con la API y base de datos en Azure, visor público responsivo con controles táctiles, flujo principal completo de punta a punta, manual de usuario y video de demostración | App móvil nativa Expo, cobro real y reconstrucción 3D métrica desde fotografías |

## Fuera de alcance (por ahora)

- **Aplicación móvil nativa (Expo)** — el acceso móvil para compradores se resuelve mediante el visor web responsivo (`/ver/:token`) con joystick virtual; el proyecto Expo queda en el monorepo como estructura base.
- **Cobro real** — el modelo de negocio (suscripción con plan gratuito) se diseña y se justifica en la propuesta, pero no se implementa durante el semestre.
- **Reconstrucción geométrica 3D desde fotografías** — la foto identifica mobiliario y colores de referencia, pero no calcula planos arquitectónicos métricos.
- **AR y LiDAR** — no forman parte del prototipo.

## Estado de entregables

- Flujo completo (registro, creación, autoguardado, recarga, enlace compartido `/ver/:token` y despliegue en Azure): verificado y operativo.
- Prueba de visor móvil: verificada en navegadores Chrome y Edge con emulación de dispositivo móvil (detalle en `docs/prueba-celular.md`).
- Video de demostración (máx. 2 minutos): producido y enlazado en `README.md`.