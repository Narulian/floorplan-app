# Mapa del producto — floorplan-app

## Propuesta de valor

Escanear/medir una habitación con el celular y obtener, en minutos, un plano 2D con medidas reales y su versión 3D navegable — sin necesitar un arquitecto, un dron LiDAR, ni un software de dibujo técnico.

## Personas objetivo

| Persona | Necesidad principal | Cómo la resuelve la app |
|---|---|---|
| Corredor de propiedades | Mostrarle al comprador el tamaño real de cada ambiente sin depender de un plano antiguo o inexistente | Mide en terreno con la huincha, genera el plano al tiro y lo comparte |
| Diseñador de interiores | Saber cuánto espacio real tiene disponible antes de proponer una remodelación | Ubica muebles a escala real (silueta con proporciones correctas) y anota ideas por mueble |

## Recorrido del usuario (user journey)

```mermaid
flowchart LR
    A["Onboarding<br/>máx. 3 pasos"] --> B["Medición manual asistida<br/>huincha + entrada de medida"]
    B --> C["Editor 2D<br/>snapping 0°/45°/90°, cotas<br/>siempre visibles (largo, m²)"]
    C --> D["Extrusión 2D → 3D<br/>muros ajustables, cámara<br/>orbital / primera persona"]
    D --> E["Panel de detalle del mueble<br/>color, nota, foto"]
    E --> F["Guardar / compartir<br/>el proyecto"]
```

## Pantallas del prototipo del Hito 1

1. **Onboarding** — presenta la promesa del producto en máximo 3 pasos, sin fricción.
2. **Editor 2D** — dibujo de paredes con snapping, detección de habitación cerrada, largo y área siempre visibles (no escondidos en un menú).
3. **Vista 3D + panel de detalle** — el mismo plano extruido a muros 3D, con muebles de ejemplo tocables que abren el panel de color/nota/foto.

*Estas tres pantallas usan datos de ejemplo hardcodeados — el Hito 1 no requiere backend real ni persistencia todavía.*

## Alcance por hito

| Hito | Qué entra | Qué NO entra todavía |
|---|---|---|
| Hito 1 | Prototipo navegable con datos de ejemplo, mapa de producto, diagrama de arquitectura, comparación de stack, propuesta comercial | Backend real, base de datos, medición funcionando de verdad |
| Hito 2 | Backend/API con CRUD real, modelo de datos, autenticación | Editor conectado en producción, app móvil |
| Hito 3 | Integración completa web + móvil + backend, persistencia real, deploy | Monetización, reconocimiento automático por foto (Fase 5) |

## Fuera de alcance (por ahora)

- **Monetización** — el foco es que la app funcione y mida bien; el modelo de negocio se define después.
- **Fase 5 (post-MVP)** — generar una base 3D aproximada a partir de fotos (visión computacional + estimación de profundidad monocular). Se retoma solo después de validar el MVP con usuarios reales, y en todo caso fuera del semestre.
- **AR/LiDAR** — descartado para el MVP: los dispositivos de prueba (Vivo V2332, Redmi 9) no tienen Google Play Services for AR disponible.
