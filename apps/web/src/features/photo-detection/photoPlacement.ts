import {
  getBounds,
  getPhotoFurnitureSize,
  pointOnRoomBoundary,
  type PhotoFurnitureCategory,
  type PhotoFurnitureDepth,
  type PhotoFurnitureLevel,
  type PhotoFurnitureWall,
  type Point2D,
  type Room,
} from '@floorplan/shared'

type RoomBounds = NonNullable<ReturnType<typeof getBounds>>
type Layer = 0 | 1 | 2

export interface FurniturePlacement {
  position: [number, number, number]
  size: [number, number, number]
  nivel: PhotoFurnitureLevel
  pared: PhotoFurnitureWall
  rotation?: number
}

export interface PlacementDetection {
  id: string
  categoria: PhotoFurnitureCategory
  centroNormalizado?: [number, number]
  nivel?: PhotoFurnitureLevel
  profundidad?: PhotoFurnitureDepth
  pared?: PhotoFurnitureWall
}

interface OccupiedSpace {
  position: [number, number, number]
  size: [number, number, number]
  layer: Layer
}

const GRID_STEP = 0.1
const WALL_CLEARANCE = 0.04
const DEPTH_BAND = 0.4
const COUNTER_HEIGHT = 0.92

/** Altura del centro de los objetos que no descansan en el suelo. */
const MOUNT_HEIGHT: Partial<Record<PhotoFurnitureCategory, number>> = {
  campana: 1.75,
  tv: 1.35,
  microondas: 1.15,
  horno: 1.15,
  ventana: 1.5,
  puerta: 1.025,
}

function clamp(value: number, minimum: number, maximum: number) {
  return Math.max(minimum, Math.min(maximum, value))
}

function normalizedComponent(value: number | undefined): number {
  return typeof value === 'number' && Number.isFinite(value) ? clamp(value, 0, 1) : 0.5
}

function layerOf(nivel: PhotoFurnitureLevel): Layer {
  if (nivel === 'pared') return 2
  if (nivel === 'encimera') return 1
  return 0
}

function verticalCenter(
  nivel: PhotoFurnitureLevel,
  categoria: PhotoFurnitureCategory,
  size: FurniturePlacement['size'],
): number {
  if (nivel === 'pared') return Math.max(size[1] / 2, MOUNT_HEIGHT[categoria] ?? 1.5)
  if (nivel === 'encimera' && categoria !== 'encimera') return COUNTER_HEIGHT + size[1] / 2
  return size[1] / 2
}

/**
 * La foto se lee como una vista frontal: el eje horizontal conserva el orden
 * izquierda→derecha y la altura/profundidad declarada decide la distancia a la
 * pared del fondo. Si el proveedor declara otra pared, se ancla a ella y se
 * gira el objeto para que su frente quede dentro del recinto.
 */
function getAnchoredTarget(
  detection: PlacementDetection,
  size: FurniturePlacement['size'],
  bounds: RoomBounds,
): Point2D & { rotation: number } {
  const pared = detection.pared ?? 'fondo'
  const minimumX = bounds.minX + size[0] / 2
  const maximumX = bounds.maxX - size[0] / 2
  const minimumZ = bounds.minY + size[2] / 2 + WALL_CLEARANCE
  const maximumZ = bounds.maxY - size[2] / 2 - WALL_CLEARANCE
  const clampZ = (value: number) => clamp(
    value,
    Math.min(minimumZ, maximumZ),
    Math.max(minimumZ, maximumZ),
  )

  if (pared === 'izquierda' || pared === 'derecha') {
    const x = pared === 'izquierda'
      ? bounds.minX + size[0] / 2 + WALL_CLEARANCE
      : bounds.maxX - size[0] / 2 - WALL_CLEARANCE
    // En una pared lateral solo hay una referencia fiable: lo alto que aparece
    // el objeto en la foto. Se usa como aproximación de lejanía y el usuario
    // puede arrastrarlo después.
    const cy = normalizedComponent(detection.centroNormalizado?.[1])
    const z = minimumZ + (1 - cy) * Math.max(0, maximumZ - minimumZ)
    return {
      x,
      y: clampZ(z),
      rotation: pared === 'izquierda' ? Math.PI / 2 : -Math.PI / 2,
    }
  }

  const x = maximumX >= minimumX
    ? minimumX + normalizedComponent(detection.centroNormalizado?.[0]) * (maximumX - minimumX)
    : (bounds.minX + bounds.maxX) / 2

  if (pared === 'frente') {
    return { x, y: clampZ(maximumZ), rotation: Math.PI }
  }

  const nivel = detection.nivel ?? 'suelo'
  const profundidad: PhotoFurnitureDepth = nivel !== 'suelo'
    ? 'fondo'
    : detection.profundidad ?? 'fondo'
  const z = profundidad === 'primero'
    ? maximumZ
    : profundidad === 'media'
      ? (minimumZ + maximumZ) / 2
      : minimumZ

  return { x, y: clampZ(z), rotation: 0 }
}

/** Compatibilidad con respuestas que aún no incluyen nivel ni profundidad. */
function getLegacyTarget(center: [number, number] | undefined, bounds: RoomBounds): Point2D & { rotation: number } {
  return {
    x: bounds.minX + normalizedComponent(center?.[0]) * (bounds.maxX - bounds.minX),
    y: bounds.minY + normalizedComponent(center?.[1]) * (bounds.maxY - bounds.minY),
    rotation: 0,
  }
}

function isInsideOutline(point: Point2D, room: Room) {
  if (pointOnRoomBoundary(point, room)) return true
  let inside = false
  for (let index = 0, previous = room.outline.length - 1; index < room.outline.length; previous = index, index += 1) {
    const start = room.outline[previous]
    const end = room.outline[index]
    if ((start.y > point.y) !== (end.y > point.y)
      && point.x < ((end.x - start.x) * (point.y - start.y)) / (end.y - start.y) + start.x) {
      inside = !inside
    }
  }
  return inside
}

function footprintFits(
  x: number,
  z: number,
  size: FurniturePlacement['size'],
  layer: Layer,
  room: Room,
  occupied: OccupiedSpace[],
) {
  const halfWidth = size[0] / 2
  const halfDepth = size[2] / 2
  const samples = Math.max(2, Math.ceil(Math.max(size[0], size[2]) / 0.2))
  for (let index = 0; index <= samples; index += 1) {
    const ratio = index / samples
    const offsetX = -halfWidth + size[0] * ratio
    const offsetZ = -halfDepth + size[2] * ratio
    if (!isInsideOutline({ x: x + offsetX, y: z - halfDepth }, room)
      || !isInsideOutline({ x: x + offsetX, y: z + halfDepth }, room)
      || !isInsideOutline({ x: x - halfWidth, y: z + offsetZ }, room)
      || !isInsideOutline({ x: x + halfWidth, y: z + offsetZ }, room)) return false
  }

  // Una campana puede quedar sobre la estufa y un microondas sobre el mueble:
  // solo compiten por el mismo hueco los objetos que están en la misma altura.
  return !occupied.some((other) => other.layer === layer
    && Math.abs(x - other.position[0]) < (size[0] + other.size[0]) / 2
    && Math.abs(z - other.position[2]) < (size[2] + other.size[2]) / 2)
}

function searchGrid(
  fromX: number,
  toX: number,
  fromZ: number,
  toZ: number,
  step: number,
  consider: (x: number, z: number) => void,
) {
  for (let x = fromX; x <= toX + 1e-9; x += step) {
    for (let z = fromZ; z <= toZ + 1e-9; z += step) consider(x, z)
  }
}

export function findFurniturePlacements(
  room: Room,
  bounds: RoomBounds,
  detections: PlacementDetection[],
  excludedIds: ReadonlySet<string> = new Set<string>(),
): Map<string, FurniturePlacement> | null {
  const occupied: OccupiedSpace[] = room.furniture
    .filter((item) => !excludedIds.has(item.id))
    .map((item) => ({ position: item.position, size: item.size, layer: 0 as Layer }))
  const placements = new Map<string, FurniturePlacement>()
  const orderedDetections = detections
    .map((detection) => ({ detection, size: getPhotoFurnitureSize(detection.categoria) }))
    .sort((left, right) => right.size[0] * right.size[2] - left.size[0] * left.size[2])

  for (const { detection, size } of orderedDetections) {
    const anchored = detection.nivel !== undefined || detection.profundidad !== undefined
    const nivel = detection.nivel ?? 'suelo'
    const layer = layerOf(nivel)
    const target = anchored
      ? getAnchoredTarget(detection, size, bounds)
      : getLegacyTarget(detection.centroNormalizado, bounds)
    let best: FurniturePlacement | null = null
    let bestDistance = Number.POSITIVE_INFINITY

    const consider = (x: number, z: number) => {
      if (!footprintFits(x, z, size, layer, room, occupied)) return
      const depthWeight = anchored ? 4 : 1
      const distance = (x - target.x) ** 2 + depthWeight * (z - target.y) ** 2
      if (distance < bestDistance) {
        bestDistance = distance
        best = {
          position: [
            x,
            anchored ? verticalCenter(nivel, detection.categoria, size) : size[1] / 2,
            z,
          ],
          size,
          nivel,
          pared: detection.pared ?? 'fondo',
          rotation: target.rotation,
        }
      }
    }

    consider(target.x, target.y)
    const minimumX = bounds.minX + size[0] / 2
    const maximumX = bounds.maxX - size[0] / 2
    const minimumZ = bounds.minY + size[2] / 2
    const maximumZ = bounds.maxY - size[2] / 2

    if (anchored) {
      const band = layer === 0 ? DEPTH_BAND : 0
      searchGrid(
        minimumX,
        maximumX,
        Math.max(minimumZ, target.y - band),
        Math.min(maximumZ, target.y + band),
        GRID_STEP,
        consider,
      )
    }

    if (!best || !anchored) {
      // Segundo intento: cualquier hueco del recinto, para no perder la foto
      // completa cuando el sitio deseado está ocupado por otro mueble.
      searchGrid(minimumX, maximumX, minimumZ, maximumZ, anchored ? GRID_STEP : 0.2, consider)
    }

    if (!best) return null
    const placement = best as FurniturePlacement
    placements.set(detection.id, placement)
    occupied.push({ position: placement.position, size: placement.size, layer })
  }

  return placements
}
