import type { FloorPlan, Point2D, Room, Wall } from '../exampleFloorPlan.js'
import {
  calculateArea,
  getBoundaryPath,
  insertBoundaryPoints,
  normalizeOutline,
  pointOnRoomBoundary,
  pointOnSegment,
  samePoint,
  sameSegment,
  segmentOverlapLength,
  sameOutline,
} from '../geometry.js'
import { mergeCollinearWalls } from './walls.js'

export function splitExistingRoom(floorPlan: FloorPlan, stroke: Point2D[]): FloorPlan | null {
  const start = stroke[0]
  const end = stroke[stroke.length - 1]
  if (!start || !end || samePoint(start, end)) return null
  const existingRoom = floorPlan.rooms.find((room) => pointOnRoomBoundary(start, room) && pointOnRoomBoundary(end, room))
  if (!existingRoom) return null

  const boundary = insertBoundaryPoints(existingRoom.outline, [start, end])
  const forwardBoundary = getBoundaryPath(boundary, start, end, 1)
  const backwardBoundary = getBoundaryPath(boundary, start, end, -1)
  if (!forwardBoundary.length || !backwardBoundary.length) return null
  const firstSide = normalizeOutline([
    ...stroke,
    ...forwardBoundary.slice(1, -1).reverse(),
  ])
  const secondSide = normalizeOutline([
    ...backwardBoundary,
    ...stroke.slice(1, -1).reverse(),
  ])
  const firstArea = calculateArea(firstSide)
  const secondArea = calculateArea(secondSide)
  const originalArea = calculateArea(existingRoom.outline)
  if (firstArea < 0.01 || secondArea < 0.01 || Math.abs(firstArea + secondArea - originalArea) > 0.05) return null

  const newOutline = firstArea < secondArea ? firstSide : secondSide
  const remainingOutline = firstArea < secondArea ? secondSide : firstSide
  const newRoom: Room = {
    id: `room-${crypto.randomUUID()}`,
    name: `Nuevo recinto ${floorPlan.rooms.length + 1}`,
    kind: 'other',
    outline: newOutline,
    furniture: [],
  }
  const newRoomEdges = newOutline.map((point, index) => [point, newOutline[(index + 1) % newOutline.length]] as const)
  const remainingEdges = remainingOutline.map((point, index) => [point, remainingOutline[(index + 1) % remainingOutline.length]] as const)
  const splitPoints = [...newOutline, ...remainingOutline]
  let nextWalls: Wall[] = floorPlan.walls.flatMap((wall) => {
    if (wall.locked) return [wall]
    const uniqueSplitPoints = splitPoints.filter((point, index) => (
      splitPoints.findIndex((candidate) => samePoint(candidate, point)) === index
    ))
    const points = [wall.start, ...uniqueSplitPoints.filter((point) => !samePoint(point, wall.start) && !samePoint(point, wall.end) && pointOnSegment(point, wall.start, wall.end)), wall.end]
    const dx = wall.end.x - wall.start.x
    const dy = wall.end.y - wall.start.y
    points.sort((left, right) => (
      ((left.x - wall.start.x) * dx + (left.y - wall.start.y) * dy)
      - ((right.x - wall.start.x) * dx + (right.y - wall.start.y) * dy)
    ))
    return points.slice(0, -1).map((point, index) => ({
      ...wall,
      id: index === 0 ? wall.id : `wall-${crypto.randomUUID()}`,
      start: point,
      end: points[index + 1],
    }))
  }).map((wall) => {
    if (!wall.roomIds.includes(existingRoom.id)) return wall
    const onNewBoundary = newRoomEdges.some(([edgeStart, edgeEnd]) => (
      segmentOverlapLength(wall.start, wall.end, edgeStart, edgeEnd) > 0.01
    ))
    const onRemainingBoundary = remainingEdges.some(([edgeStart, edgeEnd]) => (
      segmentOverlapLength(wall.start, wall.end, edgeStart, edgeEnd) > 0.01
    ))
    const roomIds = wall.roomIds.filter((id) => id !== existingRoom.id)
    if (onRemainingBoundary) roomIds.push(existingRoom.id)
    if (onNewBoundary && !roomIds.includes(newRoom.id)) roomIds.push(newRoom.id)
    return { ...wall, roomIds }
  })

  const ensureBoundaryWalls = (outline: Point2D[], roomId: string) => {
    outline.forEach((point, index) => {
      const endPoint = outline[(index + 1) % outline.length]
      const dx = endPoint.x - point.x
      const dy = endPoint.y - point.y
      const lengthSquared = dx * dx + dy * dy
      const boundaryPoints = [
        point,
        ...nextWalls.flatMap((wall) => [wall.start, wall.end])
          .filter((candidate) => !samePoint(candidate, point)
            && !samePoint(candidate, endPoint)
            && pointOnSegment(candidate, point, endPoint)),
        endPoint,
      ]
        .filter((candidate, candidateIndex, all) => (
          all.findIndex((other) => samePoint(other, candidate)) === candidateIndex
        ))
        .sort((left, right) => (
          ((left.x - point.x) * dx + (left.y - point.y) * dy) / lengthSquared
          - ((right.x - point.x) * dx + (right.y - point.y) * dy) / lengthSquared
        ))

      for (let boundaryIndex = 0; boundaryIndex < boundaryPoints.length - 1; boundaryIndex += 1) {
        const start = boundaryPoints[boundaryIndex]
        const end = boundaryPoints[boundaryIndex + 1]
        const existingWall = nextWalls.find((wall) => sameSegment(wall, start, end))
        if (existingWall) {
          if (!existingWall.roomIds.includes(roomId)) {
            nextWalls = nextWalls.map((wall) => wall.id === existingWall.id
              ? { ...wall, roomIds: [...wall.roomIds, roomId] }
              : wall)
          }
          continue
        }
        const coveringLockedWall = nextWalls.find((wall) => wall.locked
          && segmentOverlapLength(wall.start, wall.end, start, end) >= Math.hypot(end.x - start.x, end.y - start.y) - 0.01)
        if (coveringLockedWall) {
          if (!coveringLockedWall.roomIds.includes(roomId)) {
            nextWalls = nextWalls.map((wall) => wall.id === coveringLockedWall.id
              ? { ...wall, roomIds: [...wall.roomIds, roomId] }
              : wall)
          }
          continue
        }
        nextWalls = [...nextWalls, {
          id: `wall-${crypto.randomUUID()}`,
          start,
          end,
          thicknessMeters: 0.14,
          heightMeters: 2.3,
          roomIds: [roomId],
          locked: false,
        }]
      }
    })
  }
  ensureBoundaryWalls(remainingOutline, existingRoom.id)
  ensureBoundaryWalls(newOutline, newRoom.id)

  return {
    ...floorPlan,
    rooms: floorPlan.rooms.map((room) => room.id === existingRoom.id
      ? { ...room, outline: remainingOutline }
      : { ...room, outline: insertBoundaryPoints(room.outline, splitPoints) })
      .concat(newRoom),
    walls: mergeCollinearWalls(nextWalls),
  }
}

export function addRoom(floorPlan: FloorPlan, points: Point2D[]): FloorPlan {
  const outline = points.length > 1 && samePoint(points[0], points[points.length - 1])
    ? points.slice(0, -1)
    : points
  if (outline.length < 2) return floorPlan
  const split = splitExistingRoom(floorPlan, outline)
  if (split) return split
  if (outline.length < 3 || calculateArea(outline) < 0.01) return floorPlan
  if (floorPlan.rooms.some((room) => sameOutline(room.outline, outline))) return floorPlan
  const room: Room = {
    id: `room-${crypto.randomUUID()}`,
    name: `Nuevo recinto ${floorPlan.rooms.length + 1}`,
    kind: 'other',
    outline,
    furniture: [],
  }
  const newWalls: Wall[] = []

  for (let index = 0; index < outline.length; index += 1) {
    const start = outline[index]
    const end = outline[(index + 1) % outline.length]
    const sharedWall = floorPlan.walls.find((wall) => sameSegment(wall, start, end))
    if (sharedWall) {
      if (!sharedWall.roomIds.includes(room.id)) {
        const roomIds = [...sharedWall.roomIds, room.id]
        floorPlan = {
          ...floorPlan,
          walls: floorPlan.walls.map((wall) => wall.id === sharedWall.id ? { ...wall, roomIds } : wall),
        }
      }
      continue
    }
    newWalls.push({
      id: `wall-${crypto.randomUUID()}`,
      start,
      end,
      thicknessMeters: 0.14,
      heightMeters: 2.3,
      roomIds: [room.id],
      locked: false,
    })
  }

  return {
    ...floorPlan,
    rooms: [...floorPlan.rooms, room],
    walls: mergeCollinearWalls([...floorPlan.walls, ...newWalls]),
  }
}
