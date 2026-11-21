import type { FloorPlan, Point2D, Wall } from '../exampleFloorPlan.js'
import { samePoint, sameSegment } from '../geometry.js'

export function mergeCollinearWalls(walls: Wall[]): Wall[] {
  const merged = [...walls]
  const angleTolerance = Math.sin(4 * Math.PI / 180)
  let didMerge = true

  while (didMerge) {
    didMerge = false
    for (let firstIndex = 0; firstIndex < merged.length && !didMerge; firstIndex += 1) {
      const first = merged[firstIndex]
      for (let secondIndex = firstIndex + 1; secondIndex < merged.length; secondIndex += 1) {
        const second = merged[secondIndex]
        const sameRoomIds = first.roomIds.length === second.roomIds.length
          && first.roomIds.every((roomId) => second.roomIds.includes(roomId))
        if (!sameRoomIds || first.locked !== second.locked
          || first.thicknessMeters !== second.thicknessMeters
          || first.heightMeters !== second.heightMeters) continue

        const shared = [first.start, first.end].flatMap((firstPoint) => (
          [second.start, second.end]
            .filter((secondPoint) => samePoint(firstPoint, secondPoint))
            .map((secondPoint) => ({ firstPoint, secondPoint }))
        ))[0]
        if (!shared) continue

        const junction = shared.firstPoint
        const incidentCount = merged.reduce((count, wall) => count
          + Number(samePoint(wall.start, junction))
          + Number(samePoint(wall.end, junction)), 0)
        if (incidentCount !== 2) continue

        const firstOuter = samePoint(first.start, junction) ? first.end : first.start
        const secondOuter = samePoint(second.start, junction) ? second.end : second.start
        const firstX = firstOuter.x - junction.x
        const firstY = firstOuter.y - junction.y
        const secondX = secondOuter.x - junction.x
        const secondY = secondOuter.y - junction.y
        const firstLength = Math.hypot(firstX, firstY)
        const secondLength = Math.hypot(secondX, secondY)
        if (firstLength === 0 || secondLength === 0) continue
        const cross = Math.abs(firstX * secondY - firstY * secondX) / (firstLength * secondLength)
        const dot = (firstX * secondX + firstY * secondY) / (firstLength * secondLength)
        if (cross > angleTolerance || dot > -Math.cos(4 * Math.PI / 180)) continue

        merged[firstIndex] = { ...first, start: firstOuter, end: secondOuter }
        merged.splice(secondIndex, 1)
        didMerge = true
        break
      }
    }
  }
  return merged
}

export function addOpenWalls(floorPlan: FloorPlan, points: Point2D[]): FloorPlan {
  const newWalls: Wall[] = []
  for (let index = 0; index < points.length - 1; index += 1) {
    const start = points[index]
    const end = points[index + 1]
    if (floorPlan.walls.some((wall) => sameSegment(wall, start, end))
      || newWalls.some((wall) => sameSegment(wall, start, end))) continue
    newWalls.push({
      id: `wall-${crypto.randomUUID()}`,
      start,
      end,
      thicknessMeters: 0.14,
      heightMeters: 2.3,
      roomIds: [],
      locked: false,
    })
  }
  return newWalls.length
    ? { ...floorPlan, walls: mergeCollinearWalls([...floorPlan.walls, ...newWalls]) }
    : floorPlan
}
