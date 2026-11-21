import type { FloorPlan, Point2D, Room, Wall } from '../exampleFloorPlan.js'
import { calculateArea, getBounds } from '../geometry.js'

export interface SpawnPoint {
  x: number
  z: number
  yaw: number
}

const MIN_SPAWN_CLEARANCE = 0.5
const GRID_STEP_METERS = 0.1

export function joystickToMovement(
  offsetX: number,
  offsetY: number,
  radius = 50,
  deadZone = 0.12,
): Point2D {
  const distance = Math.hypot(offsetX, offsetY)
  if (radius <= 0 || distance <= radius * deadZone) return { x: 0, y: 0 }
  const magnitude = Math.min(1, (distance / radius - deadZone) / (1 - deadZone))
  return {
    x: (offsetX / distance) * magnitude,
    y: (-offsetY / distance) * magnitude,
  }
}

function distanceToSegment(point: Point2D, start: Point2D, end: Point2D): number {
  const dx = end.x - start.x
  const dy = end.y - start.y
  const lengthSquared = dx * dx + dy * dy
  if (lengthSquared === 0) return Math.hypot(point.x - start.x, point.y - start.y)
  const projection = Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared))
  return Math.hypot(point.x - start.x - projection * dx, point.y - start.y - projection * dy)
}

function isInsideOutline(point: Point2D, outline: Point2D[]): boolean {
  let inside = false
  for (let index = 0, previous = outline.length - 1; index < outline.length; previous = index, index += 1) {
    const start = outline[previous]
    const end = outline[index]
    if (distanceToSegment(point, start, end) < 1e-8) return true
    const crosses = (start.y > point.y) !== (end.y > point.y)
      && point.x < ((end.x - start.x) * (point.y - start.y)) / (end.y - start.y) + start.x
    if (crosses) inside = !inside
  }
  return inside
}

function getCentroid(outline: Point2D[]): Point2D | null {
  let twiceArea = 0
  let xSum = 0
  let ySum = 0
  for (let index = 0; index < outline.length; index += 1) {
    const current = outline[index]
    const next = outline[(index + 1) % outline.length]
    const cross = current.x * next.y - next.x * current.y
    twiceArea += cross
    xSum += (current.x + next.x) * cross
    ySum += (current.y + next.y) * cross
  }
  if (Math.abs(twiceArea) < 1e-8) return null
  return { x: xSum / (3 * twiceArea), y: ySum / (3 * twiceArea) }
}

function getBoundaryClearance(point: Point2D, outline: Point2D[]): number {
  return outline.reduce((clearance, start, index) => (
    Math.min(clearance, distanceToSegment(point, start, outline[(index + 1) % outline.length]))
  ), Number.POSITIVE_INFINITY)
}

function getWallClearance(point: Point2D, walls: Wall[]): number {
  return walls.reduce((clearance, wall) => (
    Math.min(clearance, distanceToSegment(point, wall.start, wall.end) - wall.thicknessMeters / 2)
  ), Number.POSITIVE_INFINITY)
}

function getFurnitureClearance(point: Point2D, room: Room): number {
  return room.furniture.reduce((clearance, item) => {
    const offsetX = Math.max(0, Math.abs(point.x - item.position[0]) - item.size[0] / 2)
    const offsetY = Math.max(0, Math.abs(point.y - item.position[2]) - item.size[2] / 2)
    return Math.min(clearance, Math.hypot(offsetX, offsetY))
  }, Number.POSITIVE_INFINITY)
}

function getClearance(point: Point2D, room: Room, walls: Wall[]): number {
  return Math.min(
    getBoundaryClearance(point, room.outline),
    getWallClearance(point, walls),
    getFurnitureClearance(point, room),
  )
}

function getGridSpawn(room: Room, walls: Wall[]): Point2D | null {
  const bounds = getBounds(room.outline)
  if (!bounds) return null
  let bestPoint: Point2D | null = null
  let bestClearance = MIN_SPAWN_CLEARANCE
  for (let x = bounds.minX + GRID_STEP_METERS / 2; x < bounds.maxX; x += GRID_STEP_METERS) {
    for (let y = bounds.minY + GRID_STEP_METERS / 2; y < bounds.maxY; y += GRID_STEP_METERS) {
      const point = { x, y }
      if (!isInsideOutline(point, room.outline)) continue
      const clearance = getClearance(point, room, walls)
      if (clearance >= MIN_SPAWN_CLEARANCE && clearance > bestClearance) {
        bestPoint = point
        bestClearance = clearance
      }
    }
  }
  return bestPoint
}

export function findSpawnPoint(plan: FloorPlan): SpawnPoint | null {
  if (plan.rooms.length === 0) return null
  const largestRoom = plan.rooms.reduce((largest, room) => (
    calculateArea(room.outline) > calculateArea(largest.outline) ? room : largest
  ))
  const centroid = getCentroid(largestRoom.outline)
  const point = centroid
    && isInsideOutline(centroid, largestRoom.outline)
    && getClearance(centroid, largestRoom, plan.walls) >= MIN_SPAWN_CLEARANCE
    ? centroid
    : getGridSpawn(largestRoom, plan.walls)
  if (!point) return null

  const farthestVertex = largestRoom.outline.reduce((farthest, vertex) => (
    Math.hypot(vertex.x - point.x, vertex.y - point.y)
      > Math.hypot(farthest.x - point.x, farthest.y - point.y)
      ? vertex
      : farthest
  ))
  return {
    x: point.x,
    z: point.y,
    yaw: Math.atan2(-(farthestVertex.x - point.x), -(farthestVertex.y - point.y)),
  }
}

interface WallContact {
  normalX: number
  normalY: number
  penetration: number
}

export function createMovementScratch() {
  return {
    movement: { x: 0, y: 0 },
    requestedStep: { x: 0, y: 0 },
    candidate: { x: 0, y: 0 },
    noMovement: { x: 0, y: 0 },
    contact: { normalX: 0, normalY: 0, penetration: 0 },
    candidateContact: { normalX: 0, normalY: 0, penetration: 0 },
  }
}

function getWallContact(
  point: Point2D,
  wall: Wall,
  radius: number,
  movement: Point2D,
  contact: WallContact,
): boolean {
  const segmentX = wall.end.x - wall.start.x
  const segmentY = wall.end.y - wall.start.y
  const segmentLengthSquared = segmentX * segmentX + segmentY * segmentY
  const projection = segmentLengthSquared === 0
    ? 0
    : Math.max(0, Math.min(1, ((point.x - wall.start.x) * segmentX + (point.y - wall.start.y) * segmentY) / segmentLengthSquared))
  const closestX = wall.start.x + projection * segmentX
  const closestY = wall.start.y + projection * segmentY
  const offsetX = point.x - closestX
  const offsetY = point.y - closestY
  const distance = Math.hypot(offsetX, offsetY)
  const minimumDistance = radius + Math.max(0, wall.thicknessMeters) / 2
  if (distance >= minimumDistance) return false

  let normalX: number
  let normalY: number
  if (distance > 1e-8) {
    normalX = offsetX / distance
    normalY = offsetY / distance
  } else {
    const segmentLength = Math.sqrt(segmentLengthSquared)
    normalX = segmentLength > 0 ? -segmentY / segmentLength : 1
    normalY = segmentLength > 0 ? segmentX / segmentLength : 0
    if (movement.x * normalX + movement.y * normalY > 0) {
      normalX = -normalX
      normalY = -normalY
    }
  }
  contact.normalX = normalX
  contact.normalY = normalY
  contact.penetration = minimumDistance - distance
  return true
}

function findDeepestContact(
  point: Point2D,
  walls: Wall[],
  radius: number,
  movement: Point2D,
  deepest: WallContact,
  candidate: WallContact,
): WallContact | null {
  let hasContact = false
  for (const wall of walls) {
    if (!getWallContact(point, wall, radius, movement, candidate)) continue
    if (hasContact && candidate.penetration <= deepest.penetration) continue
    deepest.normalX = candidate.normalX
    deepest.normalY = candidate.normalY
    deepest.penetration = candidate.penetration
    hasContact = true
  }
  return hasContact ? deepest : null
}

function pushOutOfWalls(
  point: Point2D,
  walls: Wall[],
  radius: number,
  noMovement: Point2D,
  deepest: WallContact,
  candidate: WallContact,
): void {
  for (let pass = 0; pass < 8; pass += 1) {
    const contact = findDeepestContact(point, walls, radius, noMovement, deepest, candidate)
    if (!contact) break
    point.x += contact.normalX * (contact.penetration + 1e-6)
    point.y += contact.normalY * (contact.penetration + 1e-6)
  }
}

export function resolveMovement(
  from: Point2D,
  to: Point2D,
  walls: Wall[],
  radius: number,
  result: Point2D = { x: 0, y: 0 },
  scratch = createMovementScratch(),
): Point2D {
  if (walls.length === 0) {
    result.x = to.x
    result.y = to.y
    return result
  }
  const safeRadius = Math.max(0, radius)
  const { movement, requestedStep, candidate, noMovement, contact, candidateContact } = scratch
  movement.x = to.x - from.x
  movement.y = to.y - from.y
  const distance = Math.hypot(movement.x, movement.y)
  result.x = from.x
  result.y = from.y
  if (distance === 0) {
    pushOutOfWalls(result, walls, safeRadius, noMovement, contact, candidateContact)
    return result
  }

  const maxStep = Math.max(safeRadius * 0.4, 0.025)
  const stepCount = Math.ceil(distance / maxStep)
  requestedStep.x = movement.x / stepCount
  requestedStep.y = movement.y / stepCount
  pushOutOfWalls(result, walls, safeRadius, noMovement, contact, candidateContact)

  for (let step = 0; step < stepCount; step += 1) {
    let stepX = requestedStep.x
    let stepY = requestedStep.y
    candidate.x = result.x + stepX
    candidate.y = result.y + stepY
    for (let pass = 0; pass < 8; pass += 1) {
      movement.x = stepX
      movement.y = stepY
      const deepestContact = findDeepestContact(candidate, walls, safeRadius, movement, contact, candidateContact)
      if (!deepestContact) break
      const inwardMovement = stepX * deepestContact.normalX + stepY * deepestContact.normalY
      if (inwardMovement < 0) {
        stepX -= inwardMovement * deepestContact.normalX
        stepY -= inwardMovement * deepestContact.normalY
      }
      candidate.x = result.x + stepX
      candidate.y = result.y + stepY
      if (Math.hypot(stepX, stepY) < 1e-8) break
    }
    pushOutOfWalls(candidate, walls, safeRadius, noMovement, contact, candidateContact)
    result.x = candidate.x
    result.y = candidate.y
  }
  return result
}