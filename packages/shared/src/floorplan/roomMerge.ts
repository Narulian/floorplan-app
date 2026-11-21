import type { FloorPlan, Point2D, Room } from '../exampleFloorPlan.js'
import {
  calculateArea,
  normalizeOutline,
  pointOnSegment,
  samePoint,
  segmentOverlapLength,
} from '../geometry.js'

export function getMergedOutline(first: Point2D[], second: Point2D[]) {
  first = normalizeOutline(first)
  second = normalizeOutline(second)
  if (first.length < 3 || second.length < 3) return null
  const vertices = [...first, ...second].filter((point, index, all) => (
    all.findIndex((candidate) => samePoint(candidate, point)) === index
  ))
  const splitEdges = (outline: Point2D[]) => outline.flatMap((start, index) => {
    const end = outline[(index + 1) % outline.length]
    const dx = end.x - start.x
    const dy = end.y - start.y
    const lengthSquared = dx * dx + dy * dy
    const points = [
      start,
      ...vertices
        .filter((point) => !samePoint(point, start) && !samePoint(point, end) && pointOnSegment(point, start, end))
        .map((point) => ({
          point,
          ratio: ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared,
        }))
        .sort((left, right) => left.ratio - right.ratio)
        .map(({ point }) => point),
      end,
    ]
    return points.slice(0, -1).map((point, pointIndex) => [point, points[pointIndex + 1]] as const)
  })

  const remainingEdges = splitEdges(first)
  for (const [start, end] of splitEdges(second)) {
    const sharedIndex = remainingEdges.findIndex(([edgeStart, edgeEnd]) => (
      samePoint(edgeStart, end) && samePoint(edgeEnd, start)
    ))
    if (sharedIndex >= 0) remainingEdges.splice(sharedIndex, 1)
    else remainingEdges.push([start, end])
  }

  if (remainingEdges.length < 3) return null
  const [firstEdge, ...unvisited] = remainingEdges
  const outline = [firstEdge[0]]
  let current = firstEdge[1]
  let remaining = [...unvisited]

  while (!samePoint(current, outline[0]) && outline.length <= remainingEdges.length) {
    outline.push(current)
    const edgeIndex = remaining.findIndex(([start, end]) => samePoint(start, current) || samePoint(end, current))
    if (edgeIndex < 0) return null
    const [start, end] = remaining[edgeIndex]
    current = samePoint(start, current) ? end : start
    remaining = remaining.filter((_, index) => index !== edgeIndex)
  }

  const expectedArea = calculateArea(first) + calculateArea(second)
  if (!samePoint(current, outline[0]) || remaining.length || Math.abs(calculateArea(outline) - expectedArea) > 0.05) return null
  return outline
}

export function getSharedBoundarySegments(first: Point2D[], second: Point2D[]) {
  const sharedSegments: Array<readonly [Point2D, Point2D]> = []
  for (let firstIndex = 0; firstIndex < first.length; firstIndex += 1) {
    const firstStart = first[firstIndex]
    const firstEnd = first[(firstIndex + 1) % first.length]
    for (let secondIndex = 0; secondIndex < second.length; secondIndex += 1) {
      const secondStart = second[secondIndex]
      const secondEnd = second[(secondIndex + 1) % second.length]
      if (segmentOverlapLength(firstStart, firstEnd, secondStart, secondEnd) > 0.01) {
        sharedSegments.push([firstStart, firstEnd])
      }
    }
  }
  return sharedSegments
}

export function mergeRooms(floorPlan: FloorPlan, firstRoom: Room, secondRoom: Room): FloorPlan | null {
  const outline = getMergedOutline(firstRoom.outline, secondRoom.outline)
  if (!outline) return null
  const mergedRoom: Room = {
    ...firstRoom,
    outline,
    furniture: [...firstRoom.furniture, ...secondRoom.furniture],
  }
  return {
    ...floorPlan,
    rooms: floorPlan.rooms.flatMap((room) => (
      room.id === firstRoom.id ? [mergedRoom] : room.id === secondRoom.id ? [] : [room]
    )),
    walls: floorPlan.walls.map((wall) => {
      const roomIds = wall.roomIds.map((roomId) => roomId === secondRoom.id ? firstRoom.id : roomId)
      return { ...wall, roomIds: roomIds.filter((roomId, index) => roomIds.indexOf(roomId) === index) }
    }),
  }
}

export function deleteWallAndMergeRooms(floorPlan: FloorPlan, wallId: string): FloorPlan {
  const wall = floorPlan.walls.find((item) => item.id === wallId)
  if (!wall) {
    return floorPlan
  }
  let next: FloorPlan = {
    ...floorPlan,
    walls: floorPlan.walls.filter((item) => item.id !== wallId),
  }
  let didMerge = true

  while (didMerge) {
    didMerge = false
    const mergeCandidates: Array<{ firstRoom: Room; secondRoom: Room }> = []
    for (let firstIndex = 0; firstIndex < next.rooms.length; firstIndex += 1) {
      const firstRoom = next.rooms[firstIndex]
      for (let secondIndex = firstIndex + 1; secondIndex < next.rooms.length; secondIndex += 1) {
        const secondRoom = next.rooms[secondIndex]
        const sharedBoundary = getSharedBoundarySegments(firstRoom.outline, secondRoom.outline)
        if (sharedBoundary.length === 0) continue

        const boundaryStillHasWall = next.walls.some((candidate) => (
          sharedBoundary.some(([start, end]) => segmentOverlapLength(start, end, candidate.start, candidate.end) > 0.01)
        ))
        if (boundaryStillHasWall) continue
        mergeCandidates.push({ firstRoom, secondRoom })
      }
    }

    mergeCandidates.sort((left, right) => Math.max(
      calculateArea(right.firstRoom.outline),
      calculateArea(right.secondRoom.outline),
    ) - Math.max(
      calculateArea(left.firstRoom.outline),
      calculateArea(left.secondRoom.outline),
    ))

    for (const { firstRoom, secondRoom } of mergeCandidates) {
      const [survivor, absorbed] = calculateArea(firstRoom.outline) >= calculateArea(secondRoom.outline)
        ? [firstRoom, secondRoom]
        : [secondRoom, firstRoom]
      const merged = mergeRooms(next, survivor, absorbed)
      if (!merged) continue
      next = merged
      didMerge = true
      break
    }
  }

  return next
}
