import type { FloorPlan, Point2D } from '../exampleFloorPlan.js'

export function getSnapPoint(point: Point2D, floorPlan: FloorPlan, draft: Point2D[]): Point2D | null {
  const candidates: Point2D[] = draft.length ? [draft[0]] : []
  for (const room of floorPlan.rooms) candidates.push(...room.outline)
  for (const wall of floorPlan.walls) {
    candidates.push(wall.start, wall.end)
    const dx = wall.end.x - wall.start.x
    const dy = wall.end.y - wall.start.y
    const lengthSquared = dx * dx + dy * dy
    if (lengthSquared === 0) continue
    const ratio = Math.max(0, Math.min(1, ((point.x - wall.start.x) * dx + (point.y - wall.start.y) * dy) / lengthSquared))
    candidates.push({ x: wall.start.x + ratio * dx, y: wall.start.y + ratio * dy })
  }

  let closest: Point2D | null = null
  let closestDistance = 0.2
  for (const candidate of candidates) {
    const distance = Math.hypot(candidate.x - point.x, candidate.y - point.y)
    if (distance < closestDistance) {
      closest = candidate
      closestDistance = distance
    }
  }
  return closest
}
