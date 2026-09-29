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
    B --> C["Editor 2D<br/>snapping en incrementos de 45°, cierre<br/>por proximidad, cotas y área visibles"]
    C --> D["Extrusión 2D → 3D<br/>un tramo de muro por segmento,<br/>cámara orbital / primera persona"]
    D --> E["Panel de detalle del mueble<br/>color, nota, foto"]
    E --> F["Guardar / compartir<br/>el proyecto"]
```

## Pantallas del prototipo del Hito 1

1. **Onboarding** — presenta la promesa del producto en 3 pasos navegables.
2. **Editor 2D** — dibujo de segmentos ajustados a incrementos de 45°; el contorno se cierra al pulsar cerca del primer vértice (menos de 0,25 m y con al menos tres puntos). Muestra las longitudes y el área calculada en m².
3. **Vista 3D + panel de detalle** — transforma cada segmento del contorno en un muro de ejemplo de 2,5 m de altura y 0,14 m de espesor; incluye cámara orbital o primera persona y muebles de ejemplo seleccionables para editar color, nota y foto.

*Las pantallas comparten en memoria el plano y los muebles mediante React Context. Los muebles son geometrías de ejemplo; todavía no hay editor de mobiliario 2D. El botón Guardar solo refleja el estado de la interfaz: el Hito 1 no incluye backend ni persistencia.*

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
