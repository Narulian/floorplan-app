import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { type FloorPlan, type Point2D, type Room, type Wall } from '@floorplan/shared'
import Button from '../../components/Button'
import InstructionsPanel from '../../components/InstructionsPanel'
import RoomDetailPanel from '../../components/RoomDetailPanel'
import { useProject } from '../../context/ProjectContext'
import { EDITOR_MODE_SHORTCUTS, useKeyboardShortcuts, type EditorMode } from '../../hooks/useKeyboardShortcuts'
import Canvas2D from './Canvas2D'
import { useWallDrawing } from './useWallDrawing'

function calculateArea(points: Point2D[]) {
  if (points.length < 3) return 0
  return Math.abs(points.reduce((sum, point, index) => {
    const next = points[(index + 1) % points.length]
    return sum + point.x * next.y - next.x * point.y
  }, 0)) / 2
}

function normalizeOutline(points: Point2D[]) {
  const outline = points.filter((point, index) => (
    index === 0 || !samePoint(point, points[index - 1])
  ))
  if (outline.length > 1 && samePoint(outline[0], outline[outline.length - 1])) outline.pop()
  return outline
}

function samePoint(left: Point2D, right: Point2D) {
  return Math.hypot(left.x - right.x, left.y - right.y) < 0.01
}

function sameSegment(wall: Wall, start: Point2D, end: Point2D) {
  return (samePoint(wall.start, start) && samePoint(wall.end, end))
    || (samePoint(wall.start, end) && samePoint(wall.end, start))
}

function mergeCollinearWalls(walls: Wall[]): Wall[] {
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

function sameOutline(left: Point2D[], right: Point2D[]) {
  if (left.length !== right.length) return false
  return left.some((point, offset) => left.every((candidate, index) => (
    samePoint(candidate, right[(index + offset) % right.length])
  )))
}

function pointOnSegment(point: Point2D, start: Point2D, end: Point2D) {
  const dx = end.x - start.x
  const dy = end.y - start.y
  const lengthSquared = dx * dx + dy * dy
  if (lengthSquared === 0) return samePoint(point, start)
  const ratio = ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared
  if (ratio < -0.001 || ratio > 1.001) return false
  const projection = { x: start.x + ratio * dx, y: start.y + ratio * dy }
  return Math.hypot(point.x - projection.x, point.y - projection.y) < 0.025
}

function pointOnRoomBoundary(point: Point2D, room: Room) {
  return room.outline.some((start, index) => pointOnSegment(point, start, room.outline[(index + 1) % room.outline.length]))
}

function insertBoundaryPoints(outline: Point2D[], splitPoints: Point2D[]) {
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

function getBoundaryPath(outline: Point2D[], start: Point2D, end: Point2D, direction: 1 | -1) {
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

function splitExistingRoom(floorPlan: FloorPlan, stroke: Point2D[]): FloorPlan | null {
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

function addRoom(floorPlan: FloorPlan, points: Point2D[]): FloorPlan {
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

function getMergedOutline(first: Point2D[], second: Point2D[]) {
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

function getSharedBoundarySegments(first: Point2D[], second: Point2D[]) {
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

function segmentOverlapLength(start: Point2D, end: Point2D, otherStart: Point2D, otherEnd: Point2D) {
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

function mergeRooms(floorPlan: FloorPlan, firstRoom: Room, secondRoom: Room): FloorPlan | null {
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

function deleteWallAndMergeRooms(floorPlan: FloorPlan, wallId: string): FloorPlan {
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

function addOpenWalls(floorPlan: FloorPlan, points: Point2D[]): FloorPlan {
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

function getSnapPoint(point: Point2D, floorPlan: FloorPlan, draft: Point2D[]): Point2D | null {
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

export default function Editor2DScreen() {
  const [mode, setMode] = useState<EditorMode>('select')
  const [saved, setSaved] = useState(true)
  const [selectedWallId, setSelectedWallId] = useState<string | null>(null)
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null)
  const wallDragSnapshotRef = useRef<FloorPlan | null>(null)
  const wallDragChangedRef = useRef(false)
  const { floorPlan, setFloorPlan, toggleWallLock, moveFurniture } = useProject()
  const { addPoint, closed, draft, reset, undo } = useWallDrawing()
  const [past, setPast] = useState<FloorPlan[]>([])
  const [future, setFuture] = useState<FloorPlan[]>([])
  const area = useMemo(
    () => floorPlan.rooms.reduce((sum, room) => sum + calculateArea(room.outline), 0),
    [floorPlan.rooms],
  )
  const furnitureCount = floorPlan.rooms.reduce((sum, room) => sum + room.furniture.length, 0)
  const drawing = mode === 'draw-wall'

  const updateFloorPlan = useCallback((next: FloorPlan) => {
    setPast((current) => [...current, floorPlan])
    setFuture([])
    setFloorPlan(next)
    setSaved(false)
  }, [floorPlan, setFloorPlan])

  useEffect(() => {
    if (!closed) return
    updateFloorPlan(addRoom(floorPlan, closed))
    reset()
    setMode('select')
  }, [closed, floorPlan, reset, updateFloorPlan])

  const save = useCallback(() => setSaved(true), [])
  const commitDraft = useCallback(() => {
    if (draft.length > 1) updateFloorPlan(addOpenWalls(floorPlan, draft))
    reset()
    setMode('select')
  }, [draft, floorPlan, reset, updateFloorPlan])
  const cancelDrawing = useCallback(() => {
    reset()
    setMode('select')
  }, [reset])
  const startDrawing = useCallback(() => {
    if (mode === 'draw-wall') return
    reset()
    setSelectedWallId(null)
    setSelectedRoomId(null)
    setMode('draw-wall')
  }, [mode, reset])
  const selectMode = useCallback(() => {
    if (mode === 'draw-wall') commitDraft()
    setMode('select')
  }, [commitDraft, mode])
  const toggleSelectedLock = useCallback(() => {
    if (mode !== 'select' || !selectedWallId) return
    const wall = floorPlan.walls.find((item) => item.id === selectedWallId)
    if (!wall) return
    toggleWallLock(wall.id)
    setSaved(false)
  }, [floorPlan.walls, mode, selectedWallId, toggleWallLock])
  const deleteSelectedWall = useCallback(() => {
    if (!selectedWallId) return
    const selectedWall = floorPlan.walls.find((wall) => wall.id === selectedWallId)
    if (!selectedWall || selectedWall.locked) return
    updateFloorPlan(deleteWallAndMergeRooms(floorPlan, selectedWallId))
    setSelectedWallId(null)
    setSelectedRoomId(null)
  }, [floorPlan, selectedWallId, updateFloorPlan])
  const deleteSelectedRoom = useCallback(() => {
    if (!selectedRoomId) return
    const room = floorPlan.rooms.find((item) => item.id === selectedRoomId)
    const hasLockedContents = room?.furniture.some((item) => item.locked)
      || floorPlan.walls.some((wall) => wall.locked && wall.roomIds.includes(selectedRoomId))
    if (hasLockedContents) return
    updateFloorPlan({
      ...floorPlan,
      rooms: floorPlan.rooms.filter((room) => room.id !== selectedRoomId),
      walls: floorPlan.walls
        .map((wall) => ({ ...wall, roomIds: wall.roomIds.filter((roomId) => roomId !== selectedRoomId) }))
        .filter((wall) => wall.roomIds.length > 0 || wall.locked),
    })
    setSelectedRoomId(null)
    setSelectedWallId(null)
  }, [floorPlan, selectedRoomId, updateFloorPlan])
  const deleteSelection = useCallback(() => {
    if (selectedWallId) deleteSelectedWall()
    else deleteSelectedRoom()
  }, [deleteSelectedRoom, deleteSelectedWall, selectedWallId])
  const undoWall = useCallback(() => {
    if (draft.length) {
      undo()
      return
    }
    const previous = past[past.length - 1]
    if (!previous) return
    setPast((current) => current.slice(0, -1))
    setFuture((current) => [...current, floorPlan])
    setFloorPlan(previous)
    setSelectedWallId(null)
    setSelectedRoomId(null)
    setSaved(false)
  }, [draft.length, floorPlan, past, setFloorPlan, undo])
  const redoWall = useCallback(() => {
    const next = future[future.length - 1]
    if (!next) return
    setFuture((current) => current.slice(0, -1))
    setPast((current) => [...current, floorPlan])
    setFloorPlan(next)
    setSelectedWallId(null)
    setSelectedRoomId(null)
    setSaved(false)
  }, [floorPlan, future, setFloorPlan])

  useKeyboardShortcuts({
    onDelete: deleteSelection,
    onCancel: cancelDrawing,
    onEnter: commitDraft,
    onModeChange: (nextMode) => {
      if (nextMode === 'draw-wall') startDrawing()
      else selectMode()
    },
    mode,
    onRedo: redoWall,
    onSave: save,
    onToggleLock: toggleSelectedLock,
    onUndo: undoWall,
  })

  const finishDrawing = commitDraft
  const snapPoint = useCallback(
    (point: Point2D) => getSnapPoint(point, floorPlan, draft),
    [draft, floorPlan],
  )
  const closesRoom = useCallback((start: Point2D, end: Point2D) => (
    !samePoint(start, end)
    && floorPlan.rooms.some((room) => pointOnRoomBoundary(start, room) && pointOnRoomBoundary(end, room))
  ), [floorPlan.rooms])
  const selectedWall = floorPlan.walls.find((wall) => wall.id === selectedWallId) ?? null
  const selectedRoom = floorPlan.rooms.find((room) => room.id === selectedRoomId) ?? null

  const onWallDragStart = useCallback(() => {
    wallDragSnapshotRef.current = floorPlan
    wallDragChangedRef.current = false
  }, [floorPlan])

  const onWallDragEnd = useCallback(() => {
    const snapshot = wallDragSnapshotRef.current
    if (snapshot && wallDragChangedRef.current) {
      setPast((current) => [...current, snapshot])
      setFuture([])
      setSaved(false)
    }
    wallDragSnapshotRef.current = null
    wallDragChangedRef.current = false
  }, [])

  const onWallDragMove = useCallback((wallId: string, pointer: Point2D) => {
    setFloorPlan((current) => {
      const wall = current.walls.find((candidate) => candidate.id === wallId)
      if (!wall || wall.locked) return current
      const dx = wall.end.x - wall.start.x
      const dy = wall.end.y - wall.start.y
      const length = Math.hypot(dx, dy)
      if (length < 0.001) return current
      const normalX = -dy / length
      const normalY = dx / length
      const midpointX = (wall.start.x + wall.end.x) / 2
      const midpointY = (wall.start.y + wall.end.y) / 2
      const projection = ((pointer.x - midpointX) * normalX) + ((pointer.y - midpointY) * normalY)
      const translation = { x: normalX * projection, y: normalY * projection }
      if (Math.hypot(translation.x, translation.y) < 0.001) return current
      const movedStart = { x: wall.start.x + translation.x, y: wall.start.y + translation.y }
      const movedEnd = { x: wall.end.x + translation.x, y: wall.end.y + translation.y }
      const affectedRooms = current.rooms.filter((room) => wall.roomIds.includes(room.id))
      if (!affectedRooms.length) {
        wallDragChangedRef.current = true
        return {
          ...current,
          walls: current.walls.map((candidate) => candidate.id === wallId ? { ...candidate, start: movedStart, end: movedEnd } : candidate),
        }
      }

      const nextRooms = current.rooms.map((room) => {
        if (!wall.roomIds.includes(room.id)) return room
        const outline = room.outline.map((point) => (
          samePoint(point, wall.start) || samePoint(point, wall.end)
            ? { x: point.x + translation.x, y: point.y + translation.y }
            : point
        ))
        if (calculateArea(outline) < 0.2) return null
        const movedFurniture = room.furniture.map((item) => ({
          ...item,
          position: [item.position[0] + translation.x, item.position[1], item.position[2] + translation.y] as [number, number, number],
        }))
        return { ...room, outline, furniture: movedFurniture }
      })

      if (nextRooms.some((room) => room === null)) return current
      wallDragChangedRef.current = true
      return {
        ...current,
        rooms: nextRooms.filter(Boolean) as Room[],
        walls: current.walls.map((candidate) => candidate.id === wallId ? { ...candidate, start: movedStart, end: movedEnd } : candidate),
      }
    })
  }, [setFloorPlan])

  const onFurnitureDragMove = useCallback((itemId: string, position: [number, number, number]) => {
    const item = floorPlan.rooms.flatMap((room) => room.furniture).find((candidate) => candidate.id === itemId)
    if (!item || item.locked) return
    moveFurniture(itemId, position)
  }, [floorPlan.rooms, moveFurniture])

  const onFurnitureDragEnd = useCallback((itemId: string, position: [number, number, number]) => {
    const item = floorPlan.rooms.flatMap((room) => room.furniture).find((candidate) => candidate.id === itemId)
    if (!item) return
    moveFurniture(itemId, position)
  }, [floorPlan.rooms, moveFurniture])

  return (
    <main className="editor-shell">
      <header className="topbar">
        <Link to="/" className="brand"><span className="brand-mark">F</span><span>floorplan <b>studio</b></span></Link>
        <div className="project-name">{floorPlan.name} <span>·</span> piso {floorPlan.level}</div>
        <div className="top-actions"><Button variant="icon" aria-label="Deshacer" onClick={undoWall} disabled={!draft.length && !past.length}>↶</Button><Button variant="icon" aria-label="Rehacer" onClick={redoWall} disabled={!future.length}><span>↷</span></Button><Button variant="secondary" onClick={save}>{saved ? 'Guardado' : 'Guardar'}</Button><div className="avatar">N</div></div>
      </header>
      <section className="workspace">
        <aside className="sidebar">
          <div className="eyebrow">PROYECTO</div><h1>{floorPlan.name}</h1>
          <div className="mode-switch"><Link className="active" to="/editor-2d">2D</Link><Link to="/editor-3d">3D</Link></div>
          <div className="panel-section"><div className="section-heading">Capas</div><button className="layer selected"><span className="layer-dot walls" />Muros <small>{floorPlan.walls.length}</small></button><button className="layer"><span className="layer-dot furniture" />Mobiliario <small>{furnitureCount}</small></button><button className="layer"><span className="layer-dot openings" />Aberturas <small>0</small></button></div>
          <div className="panel-section tools">
            <div className="section-heading">Modos de edición</div>
            <div className="active-mode-label" role="status">Modo activo: {drawing ? 'Generar pared' : 'Seleccionar'}</div>
            <div className="editor-mode-toolbar" aria-label="Modos del editor">
              <Button aria-pressed={!drawing} className={`tool ${!drawing ? 'active' : ''}`} onClick={selectMode} shortcut={EDITOR_MODE_SHORTCUTS.select.toUpperCase()} title="Seleccionar paredes y recintos">◉ Seleccionar</Button>
              <Button aria-pressed={drawing} className={`tool ${drawing ? 'active' : ''}`} onClick={startDrawing} shortcut={EDITOR_MODE_SHORTCUTS.drawWall.toUpperCase()} title="Generar pared; ajusta los extremos a paredes o esquinas cercanas">⌁ Generar pared</Button>
              <Button
                className={`tool ${selectedWall?.locked ? 'active' : ''}`}
                onClick={toggleSelectedLock}
                shortcut={EDITOR_MODE_SHORTCUTS.toggleLock.toUpperCase()}
                disabled={!selectedWall || drawing}
                title="Bloquear o desbloquear la pared seleccionada"
              >
                {selectedWall?.locked ? '🔒 Desbloquear pared' : '🔒 Bloquear pared'}
              </Button>
            </div>
            <div className="shortcut-legend">Q seleccionar · W generar pared · E bloquear · Enter confirmar · Esc cancelar</div>
          </div>
          <div className="sidebar-footer"><span className="status-dot" />{saved ? 'Todos los cambios guardados' : 'Cambios sin guardar'}</div>
        </aside>
        <section className="canvas-area">
          <div className="canvas-toolbar"><div className="toolbar-title">PISO {floorPlan.level} · VISTA SUPERIOR</div><div className="zoom-controls"><span>{floorPlan.rooms.length} habitaciones</span></div></div>
          <div className="scene scene-2d" style={{ position: 'relative' }}>
            <InstructionsPanel editor="2d" />
            <div className="drawing-grid" />
            <Canvas2D
              drawing={drawing}
              floorPlan={floorPlan}
              draft={draft}
              selectedWallId={selectedWallId}
              selectedRoomId={selectedRoomId}
              onAddPoint={addPoint}
              onSelectWall={(wallId) => {
                setSelectedWallId(wallId)
                setSelectedRoomId(null)
              }}
              onSelectRoom={(roomId) => {
                setSelectedRoomId(roomId)
                setSelectedWallId(null)
              }}
              onFurnitureDragMove={onFurnitureDragMove}
              onFurnitureDragEnd={onFurnitureDragEnd}
              onWallDragStart={onWallDragStart}
              onWallDragMove={onWallDragMove}
              onWallDragEnd={onWallDragEnd}
              snapPoint={snapPoint}
              closesRoom={closesRoom}
            />
            {drawing && <div className="canvas-hint drawing-hint"><span>{draft.length < 1 ? 'Haz clic para iniciar una pared' : 'Enter confirma esta pared · Esc cancela el trazo'}</span><button onClick={finishDrawing} disabled={draft.length < 2}>Confirmar pared</button><button onClick={cancelDrawing}>Cancelar</button></div>}
            {!drawing && <div className="canvas-hint">Clic en pared o recinto para seleccionar · <kbd>Supr</kbd> eliminar · <kbd>E</kbd> bloquear</div>}
          </div>
        </section>
        <aside className="detail-sidebar">
          <div className="eyebrow">RESUMEN</div><h2>{selectedWall ? 'Muro seleccionado' : selectedRoom ? 'Recinto seleccionado' : 'Piso completo'}</h2>
          <div className="area-card"><span>Superficie total</span><strong>{area.toFixed(2)} <small>m²</small></strong></div>
          {selectedWall ? (
            <>
              <div className="measurement-row"><span>Longitud</span><strong>{Math.hypot(selectedWall.end.x - selectedWall.start.x, selectedWall.end.y - selectedWall.start.y).toFixed(2)} m</strong></div>
              <div className="measurement-row"><span>Habitaciones</span><strong>{selectedWall.roomIds.map((id) => floorPlan.rooms.find((room) => room.id === id)?.name ?? id).join(' / ') || '—'}</strong></div>
              {selectedWall.locked && <div className="detail-tip">🔒 Muro bloqueado. Pulsa E para desbloquearlo antes de eliminarlo.</div>}
              <Button className="button-primary full-button" onClick={deleteSelectedWall} disabled={selectedWall.locked}>Eliminar muro</Button>
            </>
          ) : selectedRoom ? (
            <>
              <RoomDetailPanel room={selectedRoom} surface={calculateArea(selectedRoom.outline)} furniture={selectedRoom.furniture} />
              {(selectedRoom.furniture.some((item) => item.locked) || floorPlan.walls.some((wall) => wall.locked && wall.roomIds.includes(selectedRoom.id))) && <div className="detail-tip">Desbloquea sus elementos antes de eliminar este recinto.</div>}
              <Button
                className="button-primary full-button"
                onClick={deleteSelectedRoom}
                disabled={selectedRoom.furniture.some((item) => item.locked) || floorPlan.walls.some((wall) => wall.locked && wall.roomIds.includes(selectedRoom.id))}
              >
                Eliminar recinto
              </Button>
            </>
          ) : (
            <>
              <div className="panel-section"><div className="section-heading">Habitaciones</div>{floorPlan.rooms.map((room) => <button className="measurement-row room-select-row" key={room.id} onClick={() => setSelectedRoomId(room.id)}><span>{room.name}</span><strong>{calculateArea(room.outline).toFixed(2)} m²</strong></button>)}</div>
              <div className="detail-empty">Selecciona una habitación para eliminarla o un muro para editarlo. Las habitaciones y sus muebles se eliminan juntos.</div>
            </>
          )}
          <Link className="button button-primary full-button" to="/editor-3d">Ver en 3D <span>→</span></Link>
        </aside>
      </section>
    </main>
  )
}
