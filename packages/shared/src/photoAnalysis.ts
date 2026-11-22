import {
  filterOverlappingDetections,
  getPhotoFurnitureMatchKey,
  PHOTO_FURNITURE_CATEGORIES,
  PHOTO_FURNITURE_LABELS,
  type PhotoFurnitureCategory,
} from './photoFurniture.js'

/** Modelo usado por defecto; se puede sobrescribir con GEMINI_MODEL en la API. */
export const PHOTO_ANALYSIS_MODEL = 'gemini-3.6-flash'

export const PHOTO_ANALYSIS_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const
export type PhotoAnalysisMimeType = (typeof PHOTO_ANALYSIS_MIME_TYPES)[number]

export interface PhotoAnalysisRequest {
  imageBase64: string
  mimeType: PhotoAnalysisMimeType
}

/** Altura a la que se ve el objeto respecto del suelo de la estancia. */
export type PhotoFurnitureLevel = 'suelo' | 'encimera' | 'pared'
/** Posición relativa del objeto en la foto, de la pared del fondo al primer plano. */
export type PhotoFurnitureDepth = 'fondo' | 'media' | 'primero'
/** Pared del recinto a la que pertenece una abertura u objeto fijado. */
export type PhotoFurnitureWall = 'fondo' | 'izquierda' | 'derecha' | 'frente'

const PHOTO_FURNITURE_LEVELS: readonly PhotoFurnitureLevel[] = ['suelo', 'encimera', 'pared']
const PHOTO_FURNITURE_DEPTHS: readonly PhotoFurnitureDepth[] = ['fondo', 'media', 'primero']
const PHOTO_FURNITURE_WALLS: readonly PhotoFurnitureWall[] = ['fondo', 'izquierda', 'derecha', 'frente']

export interface PhotoAnalyzedObject {
  label: string
  categoria: PhotoFurnitureCategory
  confianza: number
  /** Posición normalizada [x, y, ancho, alto] en el rango 0..1. */
  bbox: [number, number, number, number]
  nivel: PhotoFurnitureLevel
  profundidad: PhotoFurnitureDepth
  pared: PhotoFurnitureWall
}

export interface PhotoAnalysisResult {
  objects: PhotoAnalyzedObject[]
  wallColor: string | null
  floorColor: string | null
  notes: string | null
  provider: 'gemini'
  model: string
}

const HEX_COLOR = /^#[0-9a-f]{6}$/i
const BASE64 = /^[A-Za-z0-9+/=\r\n]+$/
const MAX_IMAGE_BASE64_LENGTH = 20_000_000
const MAX_OBJECTS = 16
const MIN_BOX_SIZE = 0.02

function asCategory(value: unknown, label: string): PhotoFurnitureCategory {
  if (typeof value === 'string' && (PHOTO_FURNITURE_CATEGORIES as string[]).includes(value)) {
    const direct = value as PhotoFurnitureCategory
    if (direct !== 'otro') return direct
  }

  const mapped = getPhotoFurnitureMatchKey({ category: '', name: label })
  return mapped ?? 'otro'
}

function asConfidence(value: unknown): number {
  const number = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(number)) return 0.5
  return Math.min(1, Math.max(0, number))
}

function asBox(value: unknown): [number, number, number, number] | null {
  if (!value || typeof value !== 'object') return null
  const candidate = value as Record<string, unknown>
  const x = Number(candidate.x)
  const y = Number(candidate.y)
  const width = Number(candidate.width)
  const height = Number(candidate.height)
  if (![x, y, width, height].every(Number.isFinite)) return null
  if (width <= 0 || height <= 0) return null

  // El prompt pide coordenadas enteras 0..1000 para mejorar la precisión del modelo.
  const clamp = (number: number) => Math.min(1000, Math.max(0, number))
  const left = clamp(x)
  const top = clamp(y)
  const normalizedWidth = Math.min(1000 - left, clamp(width))
  const normalizedHeight = Math.min(1000 - top, clamp(height))
  if (normalizedWidth / 1000 < MIN_BOX_SIZE || normalizedHeight / 1000 < MIN_BOX_SIZE) return null

  return [left / 1000, top / 1000, normalizedWidth / 1000, normalizedHeight / 1000]
}

function asColor(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return HEX_COLOR.test(trimmed) ? trimmed.toLowerCase() : null
}

function asText(value: unknown, maximum: number): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed ? trimmed.slice(0, maximum) : null
}

function asOption<T extends string>(value: unknown, options: readonly T[], fallback: T): T {
  return typeof value === 'string' && (options as readonly string[]).includes(value)
    ? value as T
    : fallback
}

/** Objetos que se apoyan sobre una encimera en lugar de hacerlo en el suelo. */
export const COUNTERTOP_CATEGORIES: ReadonlySet<PhotoFurnitureCategory> = new Set([
  'microondas',
  'horno',
  'fregadero',
])

/** Objetos que se fijan a la pared y no ocupan el suelo. */
export const WALL_MOUNTED_CATEGORIES: ReadonlySet<PhotoFurnitureCategory> = new Set([
  'campana',
  'tv',
  'ventana',
  'puerta',
])

function defaultNivel(categoria: PhotoFurnitureCategory): PhotoFurnitureLevel {
  if (WALL_MOUNTED_CATEGORIES.has(categoria)) return 'pared'
  if (COUNTERTOP_CATEGORIES.has(categoria)) return 'encimera'
  return 'suelo'
}

function defaultProfundidad(nivel: PhotoFurnitureLevel, bbox: [number, number, number, number]): PhotoFurnitureDepth {
  if (nivel !== 'suelo') return 'fondo'
  return bbox[1] + bbox[3] / 2 > 0.62 ? 'primero' : 'fondo'
}

export function isPhotoAnalysisRequest(value: unknown): value is PhotoAnalysisRequest {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Record<string, unknown>
  return typeof candidate.imageBase64 === 'string'
    && candidate.imageBase64.length > 0
    && candidate.imageBase64.length <= MAX_IMAGE_BASE64_LENGTH
    && BASE64.test(candidate.imageBase64)
    && typeof candidate.mimeType === 'string'
    && (PHOTO_ANALYSIS_MIME_TYPES as readonly string[]).includes(candidate.mimeType)
}

const SYSTEM_PROMPT = `Eres un analista de interiores que convierte una foto en datos para un plano de planta.
Devuelve únicamente muebles y electrodomésticos grandes y visibles que ocupen espacio en el suelo o en una encimera.
Ignora frascos, botellas, tazas, cubiertos, juguetes, ropa, cuadros pequeños y cualquier objeto de menos de 20 cm.
No inventes objetos que no se vean. Si no hay nada claro, devuelve una lista vacía.`

const USER_PROMPT = `Identifica los muebles y electrodomésticos de esta foto de un interior.
Para cada objeto devuelve:
- label: nombre corto en español tal como se ve.
- categoria: exactamente uno de los valores permitidos por el esquema.
- confidence: número entre 0 y 1.
- bbox: recuadro ajustado al objeto con coordenadas enteras de 0 a 1000 relativas a la imagen (x, y, ancho, alto).
- nivel: "suelo" si descansa en el suelo, "encimera" si está apoyado sobre una encimera o dentro de un hueco de mueble, "pared" si está colgado o fijado a la pared (como una campana o un televisor).
- profundidad: "fondo" si está contra la pared del fondo o en la zona posterior, "media" si está a mitad de la estancia y "primero" si está en primer plano. Los objetos de nivel "encimera" o "pared" siempre son "fondo". Una cocina, un mueble modular o una estantería apoyados en la pared son "fondo" aunque se vean en la parte media de la imagen; reserva "primero" para objetos claramente separados de esa pared, como una alfombra.
- pared: "fondo", "izquierda", "derecha" o "frente" según la pared del recinto donde está la abertura u objeto fijado. Si solo se ve una pared frontal, usa "fondo"; usa "izquierda" o "derecha" solo cuando la abertura esté claramente en una pared lateral visible.
Usa "ventana" y "puerta" para las aberturas visibles en las paredes, con nivel "pared" y su pared correspondiente; no las confundas con cuadros ni con puertas de armario. Usa "encimera" para encimeras e islas de cocina; detecta la encimera como objeto independiente cuando sea visible, aunque tenga electrodomésticos encima. Usa "modulo-cocina" para el mueble alto y ancho de cocina que tiene dos puertas superiores y un hueco o apertura donde se coloca el microondas; su parte baja puede continuar hacia el fregadero. Usa "alacena" solo para muebles altos y estrechos de almacenaje sin hueco para electrodomésticos, y "mueble" para armarios o estanterías a medida que no encajen en otra categoría.
Respeta la posición relativa izquierda/derecha de la foto: no reordenes los objetos y no inventes simetrías. No incluyas objetos pequeños. Para wallColor y floorColor devuelve únicamente un código hexadecimal #RRGGBB, o una cadena vacía si no es visible; no añadas instrucciones ni texto adicional.
Añade en notes una nota breve en español si algo resulta ambiguo; si no hay nada que aclarar, devuelve una cadena vacía.`

const CATEGORY_SCHEMA = {
  type: 'STRING',
  enum: [...PHOTO_FURNITURE_CATEGORIES],
  description: 'Categoría del catálogo de la aplicación',
}

const BOX_SCHEMA = {
  type: 'OBJECT',
  properties: {
    x: { type: 'INTEGER', description: 'Esquina izquierda, de 0 a 1000' },
    y: { type: 'INTEGER', description: 'Esquina superior, de 0 a 1000' },
    width: { type: 'INTEGER', description: 'Ancho, de 0 a 1000' },
    height: { type: 'INTEGER', description: 'Alto, de 0 a 1000' },
  },
  required: ['x', 'y', 'width', 'height'],
}

const LEVEL_SCHEMA = {
  type: 'STRING',
  enum: [...PHOTO_FURNITURE_LEVELS],
  description: 'suelo, encimera o pared',
}

const DEPTH_SCHEMA = {
  type: 'STRING',
  enum: [...PHOTO_FURNITURE_DEPTHS],
  description: 'fondo, media o primero',
}

const WALL_SCHEMA = {
  type: 'STRING',
  enum: [...PHOTO_FURNITURE_WALLS],
  description: 'fondo, izquierda, derecha o frente',
}

/** Construye el cuerpo de `generateContent` con salida JSON estructurada. */
export function buildPhotoAnalysisPayload(request: PhotoAnalysisRequest): unknown {
  return {
    systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
    contents: [{
      role: 'user',
      parts: [
        { inlineData: { mimeType: request.mimeType, data: request.imageBase64 } },
        { text: USER_PROMPT },
      ],
    }],
    generationConfig: {
      // Los modelos Gemini 3.x ignoran temperature y pueden gastar el cupo de
      // salida en razonamiento interno; dejarlo fuera evita respuestas vacías.
      maxOutputTokens: 8192,
      responseMimeType: 'application/json',
      responseSchema: {
        type: 'OBJECT',
        properties: {
          objects: {
            type: 'ARRAY',
            description: 'Muebles y electrodomésticos grandes visibles',
            items: {
              type: 'OBJECT',
              properties: {
                label: { type: 'STRING', description: 'Nombre corto en español' },
                categoria: CATEGORY_SCHEMA,
                confidence: { type: 'NUMBER', description: 'Confianza entre 0 y 1' },
                bbox: BOX_SCHEMA,
                nivel: LEVEL_SCHEMA,
                profundidad: DEPTH_SCHEMA,
                pared: WALL_SCHEMA,
              },
              required: ['label', 'categoria', 'confidence', 'bbox', 'nivel', 'profundidad', 'pared'],
            },
          },
          wallColor: { type: 'STRING', description: 'Color de pared en hexadecimal' },
          floorColor: { type: 'STRING', description: 'Color del suelo en hexadecimal' },
          notes: { type: 'STRING', description: 'Observación breve en español' },
        },
        required: ['objects'],
      },
    },
  }
}

/** Extrae el texto JSON de una respuesta de `generateContent` sin asumir su forma exacta. */
export function extractPhotoAnalysisText(payload: unknown): string | null {
  if (!payload || typeof payload !== 'object') return null
  const candidates = (payload as Record<string, unknown>).candidates
  if (!Array.isArray(candidates) || candidates.length === 0) return null
  const first = candidates[0] as Record<string, unknown> | null
  const content = first?.content as Record<string, unknown> | undefined
  if (!content || !Array.isArray(content.parts)) return null

  const texts = content.parts
    .filter((part): part is Record<string, unknown> => Boolean(part) && typeof part === 'object')
    // Los modelos con razonamiento pueden incluir partes de pensamiento que no
    // son el JSON final; se descartan antes de intentar analizar la respuesta.
    .filter((part) => part.thought !== true)
    .map((part) => part.text)
    .filter((value): value is string => typeof value === 'string')
    .map((value) => value.trim())
    .filter(Boolean)

  if (texts.length === 0) return null

  // Si el modelo emitió varias partes, la última que sea JSON válido es la
  // respuesta final; las anteriores pueden ser texto de razonamiento.
  for (const candidate of [...texts].reverse()) {
    try {
      JSON.parse(candidate)
      return candidate
    } catch {
      // Se prueba la siguiente parte.
    }
  }

  return texts.join('')
}

/** Valida y convierte la respuesta del modelo antes de dejarla entrar en la app. */
export function normalizePhotoAnalysis(value: unknown, model = PHOTO_ANALYSIS_MODEL): PhotoAnalysisResult {
  const payload = value && typeof value === 'object' ? value as Record<string, unknown> : {}
  const rawObjects = Array.isArray(payload.objects) ? payload.objects : []

  const objects = filterOverlappingDetections(
    rawObjects.flatMap((entry): PhotoAnalyzedObject[] => {
      if (!entry || typeof entry !== 'object') return []
      const candidate = entry as Record<string, unknown>
      const bbox = asBox(candidate.bbox)
      if (!bbox) return []

      const label = asText(candidate.label, 80)
        ?? PHOTO_FURNITURE_LABELS[asCategory(candidate.categoria, '')]
      const categoria = asCategory(candidate.categoria, label)
      const nivel = asOption(candidate.nivel, PHOTO_FURNITURE_LEVELS, defaultNivel(categoria))
      const profundidad = asOption(
        candidate.profundidad,
        PHOTO_FURNITURE_DEPTHS,
        defaultProfundidad(nivel, bbox),
      )
      const pared = asOption(candidate.pared, PHOTO_FURNITURE_WALLS, 'fondo')
      return [{
        label,
        categoria,
        confianza: asConfidence(candidate.confidence),
        bbox,
        nivel,
        profundidad,
        pared,
      }]
    }).slice(0, MAX_OBJECTS),
  )

  return {
    objects,
    wallColor: asColor(payload.wallColor),
    floorColor: asColor(payload.floorColor),
    notes: asText(payload.notes, 300),
    provider: 'gemini',
    model,
  }
}
