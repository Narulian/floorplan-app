import type { FurnitureItem } from './exampleFloorPlan.js'
import { normalizeFurnitureText } from './roomClassification.js'

export type PhotoFurnitureCategory =
  | 'silla'
  | 'sofa'
  | 'cama'
  | 'mesa'
  | 'tv'
  | 'refrigerador'
  | 'microondas'
  | 'horno'
  | 'fregadero'
  | 'estufa'
  | 'campana'
  | 'ventana'
  | 'puerta'
  | 'modulo-cocina'
  | 'alacena'
  | 'encimera'
  | 'mueble'
  | 'florero'
  | 'otro'

export const PHOTO_FURNITURE_CATEGORIES: PhotoFurnitureCategory[] = [
  'silla',
  'sofa',
  'cama',
  'mesa',
  'tv',
  'refrigerador',
  'microondas',
  'horno',
  'fregadero',
  'estufa',
  'campana',
  'ventana',
  'puerta',
  'modulo-cocina',
  'alacena',
  'encimera',
  'mueble',
  'florero',
  'otro',
]

export const PHOTO_FURNITURE_LABELS: Record<PhotoFurnitureCategory, string> = {
  silla: 'Silla',
  sofa: 'Sofá',
  cama: 'Cama',
  mesa: 'Mesa',
  tv: 'TV',
  refrigerador: 'Refrigerador',
  microondas: 'Microondas',
  horno: 'Horno',
  fregadero: 'Fregadero',
  estufa: 'Estufa',
  campana: 'Campana extractora',
  ventana: 'Ventana',
  puerta: 'Puerta',
  'modulo-cocina': 'Módulo de cocina',
  alacena: 'Alacena',
  encimera: 'Encimera',
  mueble: 'Mueble a medida',
  florero: 'Florero',
  otro: 'Otro',
}

export type PhotoFurnitureSize = [number, number, number]

export const PHOTO_FURNITURE_SIZES: Record<PhotoFurnitureCategory, PhotoFurnitureSize> = {
  silla: [0.5, 0.9, 0.5],
  sofa: [1.8, 0.8, 0.7],
  cama: [1.5, 0.42, 2],
  mesa: [1.1, 0.75, 0.8],
  tv: [1.2, 0.4, 0.4],
  refrigerador: [0.7, 2, 0.75],
  microondas: [0.6, 0.35, 0.4],
  horno: [0.6, 0.6, 0.6],
  fregadero: [0.8, 0.2, 0.5],
  estufa: [0.6, 0.85, 0.6],
  campana: [0.7, 0.35, 0.5],
  ventana: [1.2, 1.2, 0.12],
  puerta: [0.9, 2.05, 0.12],
  'modulo-cocina': [1.6, 2.2, 0.6],
  alacena: [0.8, 2, 0.6],
  encimera: [1.8, 0.92, 0.65],
  mueble: [0.9, 1.9, 0.55],
  florero: [0.3, 0.5, 0.3],
  otro: [0.9, 0.8, 0.9],
}

/** Solo se aceptan clases COCO que representen muebles o electrodomésticos de la app. */
export const COCO_TO_PHOTO_CATEGORY: Record<string, PhotoFurnitureCategory> = {
  chair: 'silla',
  couch: 'sofa',
  bed: 'cama',
  'dining table': 'mesa',
  tv: 'tv',
  refrigerator: 'refrigerador',
  microwave: 'microondas',
  oven: 'horno',
  sink: 'fregadero',
  vase: 'florero',
  'potted plant': 'florero',
}

/** Umbrales por clase para reducir falsos positivos en objetos confundidos con frecuencia. */
export const COCO_MIN_CONFIDENCE: Record<string, number> = {
  refrigerator: 0.7,
  microwave: 0.6,
  oven: 0.6,
  sink: 0.6,
  'dining table': 0.55,
  vase: 0.6,
  'potted plant': 0.6,
}

export function getPhotoFurnitureCategory(cocoClass: string): PhotoFurnitureCategory | null {
  return COCO_TO_PHOTO_CATEGORY[cocoClass] ?? null
}

export function getCocoMinimumConfidence(cocoClass: string): number {
  return COCO_MIN_CONFIDENCE[cocoClass] ?? 0.5
}

export interface PhotoFurnitureDetectionLike {
  id: string
  categoria: PhotoFurnitureCategory
  confianza: number
}

export interface PhotoFurnitureMatch {
  detectionId: string
  replaceId?: string
}

export interface OverlappingDetection {
  bbox: [number, number, number, number]
  confianza: number
}

export interface FurniturePhotoUpdate {
  furniture: FurnitureItem
  replaceId?: string
}

export function getPhotoFurnitureSize(category: PhotoFurnitureCategory): PhotoFurnitureSize {
  return [...PHOTO_FURNITURE_SIZES[category]] as PhotoFurnitureSize
}

export function getPhotoFurnitureMatchKey(
  piece: Pick<FurnitureItem, 'category' | 'name'>,
): PhotoFurnitureCategory | null {
  const text = normalizeFurnitureText(`${piece.category} ${piece.name}`)

  if (/(refrigerador|refrigerator|fridge|nevera|frigorifico)/.test(text)) return 'refrigerador'
  if (/(modulo de cocina|modulo cocina|cocina modular|mueble de cocina|mueble modular|alacena con microondas)/.test(text)) return 'modulo-cocina'
  if (/(ventana|ventanal|window)/.test(text)) return 'ventana'
  if (/(puerta|door)/.test(text)) return 'puerta'
  if (/(microondas|microwave)/.test(text)) return 'microondas'
  if (/(horno|oven)/.test(text)) return 'horno'
  if (/(fregadero|lavaplatos|sink)/.test(text)) return 'fregadero'
  if (/(estufa|stove|cocina a gas)/.test(text)) return 'estufa'
  if (/(campana|extractor|hood)/.test(text)) return 'campana'
  if (/(alacena|despensero|pantry|cabinet)/.test(text)) return 'alacena'
  if (/(encimera|countertop|counter|isla de cocina|isla|barra)/.test(text)) return 'encimera'
  if (/(mueble a medida|mueble|armario|gabinete|cupboard|almacenaje)/.test(text)) return 'mueble'
  if (/(florero|jarron|vase|potted plant|planta)/.test(text)) return 'florero'
  if (/(silla|chair|sillon|butaca)/.test(text)) return 'silla'
  if (/(sofa|sofa modular|living)/.test(text)) return 'sofa'
  if (/(cama|bed|matrimonio|individual)/.test(text)) return 'cama'
  if (/(mesa|table|comedor)/.test(text)) return 'mesa'
  if (/(tv|television|televisor)/.test(text)) return 'tv'
  return null
}

export function matchPhotoFurnitureDetections(
  detections: PhotoFurnitureDetectionLike[],
  existing: FurnitureItem[],
): PhotoFurnitureMatch[] {
  const candidates = new Map<PhotoFurnitureCategory, FurnitureItem[]>()

  for (const item of existing) {
    if (item.locked) continue
    const key = getPhotoFurnitureMatchKey(item)
    if (!key) continue
    const group = candidates.get(key) ?? []
    group.push(item)
    candidates.set(key, group)
  }

  const matches = new Map<string, PhotoFurnitureMatch>(
    detections.map((detection) => [detection.id, { detectionId: detection.id }]),
  )
  const usedIds = new Set<string>()

  for (const detection of [...detections].sort((left, right) => right.confianza - left.confianza)) {
    const key = getPhotoFurnitureMatchKey({
      category: detection.categoria,
      name: PHOTO_FURNITURE_LABELS[detection.categoria],
    })
    const target = key ? (candidates.get(key) ?? []).find((item) => !usedIds.has(item.id)) : undefined
    if (!target) continue
    usedIds.add(target.id)
    matches.set(detection.id, { detectionId: detection.id, replaceId: target.id })
  }

  return detections.map((detection) => (
    matches.get(detection.id) ?? { detectionId: detection.id }
  ))
}

function intersectionOverUnion(left: OverlappingDetection, right: OverlappingDetection) {
  const [leftX, leftY, leftWidth, leftHeight] = left.bbox
  const [rightX, rightY, rightWidth, rightHeight] = right.bbox
  const overlapWidth = Math.max(0, Math.min(leftX + leftWidth, rightX + rightWidth) - Math.max(leftX, rightX))
  const overlapHeight = Math.max(0, Math.min(leftY + leftHeight, rightY + rightHeight) - Math.max(leftY, rightY))
  const intersection = overlapWidth * overlapHeight
  const union = leftWidth * leftHeight + rightWidth * rightHeight - intersection
  return union > 0 ? intersection / union : 0
}

export function filterOverlappingDetections<T extends OverlappingDetection>(
  detections: T[],
  minimumOverlap = 0.55,
): T[] {
  const selected: T[] = []
  for (const detection of [...detections].sort((left, right) => right.confianza - left.confianza)) {
    const isDuplicate = selected.some((candidate) => (
      intersectionOverUnion(candidate, detection) >= minimumOverlap
    ))
    if (!isDuplicate) selected.push(detection)
  }
  return selected
}
