import { describe, expect, it } from 'vitest'
import {
  calculateArea,
  exampleFloorPlan,
  createStudioApartment,
  createTwoBedroomApartment,
  detectRoomType,
  findSpawnPoint,
  getFloorNames,
  getRoomKindFromType,
  type FloorPlan,
  type Point2D,
  type Room,
} from './index'

const templates = [createStudioApartment, createTwoBedroomApartment]

function containsPoint(outline: Point2D[], point: Point2D): boolean {
  let inside = false
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const a = outline[i]
    const b = outline[j]
    const crosses = (a.y > point.y) !== (b.y > point.y)
      && point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x
    if (crosses) inside = !inside
  }
  return inside || outline.some((pointOnEdge, index) => {
    const next = outline[(index + 1) % outline.length]
    const cross = (point.x - pointOnEdge.x) * (next.y - pointOnEdge.y)
      - (point.y - pointOnEdge.y) * (next.x - pointOnEdge.x)
    return Math.abs(cross) < 1e-8
      && point.x >= Math.min(pointOnEdge.x, next.x) - 1e-8
      && point.x <= Math.max(pointOnEdge.x, next.x) + 1e-8
      && point.y >= Math.min(pointOnEdge.y, next.y) - 1e-8
      && point.y <= Math.max(pointOnEdge.y, next.y) + 1e-8
  })
}

function furnitureBounds(item: Room['furniture'][number]) {
  const [x, , z] = item.position
  const [width, , depth] = item.size
  return { left: x - width / 2, right: x + width / 2, top: z - depth / 2, bottom: z + depth / 2 }
}

function interiorsOverlap(a: Room, b: Room): boolean {
  const left = Math.max(Math.min(...a.outline.map((point) => point.x)), Math.min(...b.outline.map((point) => point.x)))
  const right = Math.min(Math.max(...a.outline.map((point) => point.x)), Math.max(...b.outline.map((point) => point.x)))
  const top = Math.max(Math.min(...a.outline.map((point) => point.y)), Math.min(...b.outline.map((point) => point.y)))
  const bottom = Math.min(Math.max(...a.outline.map((point) => point.y)), Math.max(...b.outline.map((point) => point.y)))
  if (left >= right || top >= bottom) return false
  for (let x = left + 0.025; x < right; x += 0.05) {
    for (let y = top + 0.025; y < bottom; y += 0.05) {
      const sample = { x, y }
      if (containsPoint(a.outline, sample) && containsPoint(b.outline, sample)) return true
    }
  }
  return false
}

function expectValidTemplate(plan: FloorPlan) {
  const ids = [
    plan.id,
    ...plan.rooms.map((room) => room.id),
    ...plan.walls.map((wall) => wall.id),
    ...plan.rooms.flatMap((room) => room.furniture.map((item) => item.id)),
  ]
  expect(new Set(ids).size).toBe(ids.length)

  const roomIds = new Set(plan.rooms.map((room) => room.id))
  for (const wall of plan.walls) {
    expect(wall.roomIds.length).toBeGreaterThanOrEqual(0)
    expect(wall.roomIds.length).toBeLessThanOrEqual(2)
    expect(wall.roomIds.every((id) => roomIds.has(id))).toBe(true)
  }

  for (const room of plan.rooms) {
    expect(room.outline.length).toBeGreaterThanOrEqual(3)
    expect(calculateArea(room.outline)).toBeGreaterThan(0)
    for (let index = 0; index < room.outline.length; index += 1) {
      const current = room.outline[index]
      const next = room.outline[(index + 1) % room.outline.length]
      expect(current).not.toEqual(next)
    }

    const furniture = room.furniture
    for (let index = 0; index < furniture.length; index += 1) {
      const bounds = furnitureBounds(furniture[index])
      const corners = [
        { x: bounds.left, y: bounds.top },
        { x: bounds.right, y: bounds.top },
        { x: bounds.right, y: bounds.bottom },
        { x: bounds.left, y: bounds.bottom },
      ]
      expect(corners.every((corner) => containsPoint(room.outline, corner))).toBe(true)
      for (let otherIndex = index + 1; otherIndex < furniture.length; otherIndex += 1) {
        const other = furnitureBounds(furniture[otherIndex])
        expect(bounds.left < other.right && bounds.right > other.left
          && bounds.top < other.bottom && bounds.bottom > other.top).toBe(false)
      }
    }
    expect(room.type).toBe(detectRoomType(room.furniture))
    expect(room.kind).toBe(getRoomKindFromType(room.type ?? ''))
  }

  for (let index = 0; index < plan.rooms.length; index += 1) {
    for (let otherIndex = index + 1; otherIndex < plan.rooms.length; otherIndex += 1) {
      expect(interiorsOverlap(plan.rooms[index], plan.rooms[otherIndex])).toBe(false)
    }
  }
}

describe('floor plan templates', () => {
  it.each(templates)('creates a valid plan (%#)', (createTemplate) => {
    const plan = createTemplate()
    expectValidTemplate(plan)
  })

  it('creates a 30 m² studio with one integrated living-bedroom-kitchen and a separate bathroom', () => {
    const plan = createStudioApartment()
    expect(plan.rooms).toHaveLength(2)
    expect(plan.rooms[0].name).toContain('cocina americana')
    expect(plan.rooms[1].kind).toBe('bathroom')
    expect(plan.rooms.reduce((area, room) => area + calculateArea(room.outline), 0)).toBe(30)
    expect(plan.walls.filter((wall) => wall.roomIds.includes(plan.rooms[0].id) && wall.roomIds.includes(plan.rooms[1].id))).toHaveLength(3)
  })

  it('creates a 58.5 m² two-bedroom apartment with two bathrooms', () => {
    const plan = createTwoBedroomApartment()
    expect(plan.rooms).toHaveLength(6)
    expect(plan.rooms.filter((room) => room.kind === 'bedroom')).toHaveLength(2)
    expect(plan.rooms.filter((room) => room.kind === 'bathroom')).toHaveLength(2)
    expect(plan.rooms.reduce((area, room) => area + calculateArea(room.outline), 0)).toBe(58.5)
  })
})

describe('first-person spawn point', () => {
  it.each([createStudioApartment(), createTwoBedroomApartment(), exampleFloorPlan])(
    'finds a clear spawn in the largest room of %s',
    (plan) => {
      const spawn = findSpawnPoint(plan)
      expect(spawn).not.toBeNull()
      if (!spawn) return

      const largestRoom = plan.rooms.reduce((largest, room) => (
        calculateArea(room.outline) > calculateArea(largest.outline) ? room : largest
      ))
      expect(containsPoint(largestRoom.outline, { x: spawn.x, y: spawn.z })).toBe(true)
      for (const item of largestRoom.furniture) {
        const offsetX = Math.max(0, Math.abs(spawn.x - item.position[0]) - item.size[0] / 2)
        const offsetZ = Math.max(0, Math.abs(spawn.z - item.position[2]) - item.size[2] / 2)
        expect(Math.hypot(offsetX, offsetZ)).toBeGreaterThanOrEqual(0.5)
      }
      for (const wall of plan.walls) {
        const distance = Math.max(0, Math.min(1, ((spawn.x - wall.start.x) * (wall.end.x - wall.start.x)
          + (spawn.z - wall.start.y) * (wall.end.y - wall.start.y))
          / ((wall.end.x - wall.start.x) ** 2 + (wall.end.y - wall.start.y) ** 2)))
        const closestX = wall.start.x + distance * (wall.end.x - wall.start.x)
        const closestZ = wall.start.y + distance * (wall.end.y - wall.start.y)
        expect(Math.hypot(spawn.x - closestX, spawn.z - closestZ) - wall.thicknessMeters / 2).toBeGreaterThanOrEqual(0.5)
      }
    },
  )

  it('returns null when the plan has no rooms', () => {
    expect(findSpawnPoint({ ...exampleFloorPlan, rooms: [], walls: [] })).toBeNull()
  })
})

describe('floor naming', () => {
  it('numbers an unsuffixed project as floors 1 and 2', () => {
    expect(getFloorNames('Casa')).toEqual({
      firstFloorName: 'Casa — Piso 1',
      secondFloorName: 'Casa — Piso 2',
    })
  })

  it('replaces an existing floor suffix', () => {
    expect(getFloorNames('Casa — Piso 1')).toEqual({
      firstFloorName: 'Casa — Piso 1',
      secondFloorName: 'Casa — Piso 2',
    })
  })
})
