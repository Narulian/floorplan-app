import type { Point2D, Room, Wall } from './exampleFloorPlan.js'

export interface Bounds2D {
  minX: number
  minY: number
  maxX: number
  maxY: number
}

export function getWallColor(wall: Wall, rooms: Room[]) {
  return wall.color
    ?? wall.roomIds.map((roomId) => rooms.find((room) => room.id === roomId)?.wallColor).find(Boolean)
    ?? (wall.roomIds.length === 2 ? '#315f5a' : '#123b4a')
}

export function getBounds(points: Point2D[]): Bounds2D | null {
  if (points.length === 0) return null

  return points.reduce<Bounds2D>((bounds, point) => ({
    minX: Math.min(bounds.minX, point.x),
    minY: Math.min(bounds.minY, point.y),
    maxX: Math.max(bounds.maxX, point.x),
    maxY: Math.max(bounds.maxY, point.y),
  }), {
    minX: points[0].x,
    minY: points[0].y,
    maxX: points[0].x,
    maxY: points[0].y,
  })
}

export function calculateArea(points: Point2D[]) {
  if (points.length < 3) return 0
  return Math.abs(points.reduce((sum, point, index) => {
    const next = points[(index + 1) % points.length]
    return sum + point.x * next.y - next.x * point.y
  }, 0)) / 2
}

export function normalizeOutline(points: Point2D[]) {
  const outline = points.filter((point, index) => (
    index === 0 || !samePoint(point, points[index - 1])
  ))
  if (outline.length > 1 && samePoint(outline[0], outline[outline.length - 1])) outline.pop()
  return outline
}

export function samePoint(left: Point2D, right: Point2D) {
  return Math.hypot(left.x - right.x, left.y - right.y) < 0.01
}

export function sameSegment(wall: Wall, start: Point2D, end: Point2D) {
  return (samePoint(wall.start, start) && samePoint(wall.end, end))
    || (samePoint(wall.start, end) && samePoint(wall.end, start))
}

export function sameOutline(left: Point2D[], right: Point2D[]) {
  if (left.length !== right.length) return false
  return left.some((point, offset) => left.every((candidate, index) => (
    samePoint(candidate, right[(index + offset) % right.length])
  )))
}

export function pointOnSegment(point: Point2D, start: Point2D, end: Point2D) {
  const dx = end.x - start.x
  const dy = end.y - start.y
  const lengthSquared = dx * dx + dy * dy
  if (lengthSquared === 0) return samePoint(point, start)
  const ratio = ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared
  if (ratio < -0.001 || ratio > 1.001) return false
  const projection = { x: start.x + ratio * dx, y: start.y + ratio * dy }
  return Math.hypot(point.x - projection.x, point.y - projection.y) < 0.025
}

export function pointOnRoomBoundary(point: Point2D, room: Room) {
  return room.outline.some((start, index) => pointOnSegment(point, start, room.outline[(index + 1) % room.outline.length]))
}

export function insertBoundaryPoints(outline: Point2D[], splitPoints: Point2D[]) {
  return outline.flatMap((start, index) => {
    const end = outline[(index + 1) % outline.length]
    const dx = end.x - start.x
    const dy = end.y - start.y
    const lengthSquared = dx * dx + dy * dy
    const interiorPoints = splitPoints
      .filter((point) => !samePoint(point, start) && !samePoint(point, end) && pointOnSegment(point, start, end))
      .map((point) => ({
        point,
        ratio: ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared,
      }))
      .sort((left, right) => left.ratio - right.ratio)
    return [start, ...interiorPoints.map(({ point }) => point)]
  })
}

export function getBoundaryPath(outline: Point2D[], start: Point2D, end: Point2D, direction: 1 | -1) {
  const startIndex = outline.findIndex((point) => samePoint(point, start))
  const endIndex = outline.findIndex((point) => samePoint(point, end))
  if (startIndex < 0 || endIndex < 0) return []
  const path = [outline[startIndex]]
  let index = startIndex
  while (index !== endIndex && path.length <= outline.length) {
    index = (index + direction + outline.length) % outline.length
    path.push(outline[index])
  }
  return path
}

export function segmentOverlapLength(start: Point2D, end: Point2D, otherStart: Point2D, otherEnd: Point2D) {
  const dx = end.x - start.x
  const dy = end.y - start.y
  const length = Math.hypot(dx, dy)
  if (length === 0) return 0
  const otherStartOffset = Math.abs(dx * (otherStart.y - start.y) - dy * (otherStart.x - start.x)) / length
  const otherEndOffset = Math.abs(dx * (otherEnd.y - start.y) - dy * (otherEnd.x - start.x)) / length
  if (otherStartOffset > 0.025 || otherEndOffset > 0.025) return 0

  const unitX = dx / length
  const unitY = dy / length
  const firstMin = 0
  const firstMax = length
  const otherProjectionStart = (otherStart.x - start.x) * unitX + (otherStart.y - start.y) * unitY
  const otherProjectionEnd = (otherEnd.x - start.x) * unitX + (otherEnd.y - start.y) * unitY
  const overlapStart = Math.max(firstMin, Math.min(otherProjectionStart, otherProjectionEnd))
  const overlapEnd = Math.min(firstMax, Math.max(otherProjectionStart, otherProjectionEnd))
  return Math.max(0, overlapEnd - overlapStart)
}
