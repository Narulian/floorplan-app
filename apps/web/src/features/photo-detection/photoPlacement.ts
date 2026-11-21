import {
  getBounds,
  getPhotoFurnitureSize,
  pointOnRoomBoundary,
  type PhotoFurnitureCategory,
  type Point2D,
  type Room,
} from '@floorplan/shared'

type RoomBounds = NonNullable<ReturnType<typeof getBounds>>

export interface FurniturePlacement {
  position: [number, number, number]
  size: [number, number, number]
}

export interface PlacementDetection {
  id: string
  categoria: PhotoFurnitureCategory
  centroNormalizado?: [number, number]
}

function clamp(value: number, minimum: number, maximum: number) {
  return Math.max(minimum, Math.min(maximum, value))
}

function getTargetPoint(center: [number, number] | undefined, bounds: RoomBounds): Point2D {
  const normalizedX = center?.[0]
  const normalizedY = center?.[1]
  const x = typeof normalizedX === 'number' && Number.isFinite(normalizedX) ? normalizedX : 0.5
  const y = typeof normalizedY === 'number' && Number.isFinite(normalizedY) ? normalizedY : 0.5
  return {
    x: bounds.minX + clamp(x, 0, 1) * (bounds.maxX - bounds.minX),
    y: bounds.minY + clamp(y, 0, 1) * (bounds.maxY - bounds.minY),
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
  room: Room,
  occupied: FurniturePlacement[],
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

  return !occupied.some((other) => (
    Math.abs(x - other.position[0]) < (size[0] + other.size[0]) / 2
    && Math.abs(z - other.position[2]) < (size[2] + other.size[2]) / 2
  ))
}

export function findFurniturePlacements(
  room: Room,
  bounds: RoomBounds,
  detections: PlacementDetection[],
  excludedIds: ReadonlySet<string> = new Set<string>(),
): Map<string, FurniturePlacement> | null {
  const occupied: FurniturePlacement[] = room.furniture
    .filter((item) => !excludedIds.has(item.id))
    .map((item) => ({ position: item.position, size: item.size }))
  const placements = new Map<string, FurniturePlacement>()
  const orderedDetections = detections
    .map((detection) => ({ detection, size: getPhotoFurnitureSize(detection.categoria) }))
    .sort((left, right) => right.size[0] * right.size[2] - left.size[0] * left.size[2])

  for (const { detection, size } of orderedDetections) {
    const target = getTargetPoint(detection.centroNormalizado, bounds)
    let best: FurniturePlacement | null = null
    let bestDistance = Number.POSITIVE_INFINITY

    const consider = (x: number, z: number) => {
      if (!footprintFits(x, z, size, room, occupied)) return
      const distance = (x - target.x) ** 2 + (z - target.y) ** 2
      if (distance < bestDistance) {
        bestDistance = distance
        best = { position: [x, size[1] / 2, z], size }
      }
    }

    consider(target.x, target.y)
    for (let x = bounds.minX + size[0] / 2; x <= bounds.maxX - size[0] / 2; x += 0.2) {
      for (let z = bounds.minY + size[2] / 2; z <= bounds.maxY - size[2] / 2; z += 0.2) {
        consider(x, z)
      }
    }

    if (!best) return null
    const placement = best as FurniturePlacement
    placements.set(detection.id, placement)
    occupied.push(placement)
  }

  return placements
}
