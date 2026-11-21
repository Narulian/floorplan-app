import { describe, expect, it } from 'vitest'
import type { FloorPlan, FurnitureItem, Point2D, Room, Wall } from './exampleFloorPlan'
import {
  addOpenWalls,
  addFurnitureToRoom,
  addRoom,
  applyFurnitureUpdatesInRoom,
  calculateArea,
  deleteWallAndMergeRooms,
  mergeCollinearWalls,
  moveFurnitureInPlan,
  pointOnSegment,
  removeFurnitureFromPlan,
  samePoint,
  segmentOverlapLength,
  splitExistingRoom,
  updateFurnitureInPlan,
} from './index'

function createRoom(id: string, outline: Point2D[]): Room {
  return {
    id,
    name: id,
    kind: 'other',
    outline,
    furniture: [],
  }
}

function createWall(
  id: string,
  start: Point2D,
  end: Point2D,
  roomIds: string[] = [],
  locked = false,
): Wall {
  return {
    id,
    start,
    end,
    thicknessMeters: 0.14,
    heightMeters: 2.3,
    roomIds,
    locked,
  }
}

function createPlan(rooms: Room[] = [], walls: Wall[] = []): FloorPlan {
  return { id: 'test-plan', name: 'Test plan', level: 1, rooms, walls }
}

function expectRoomSplit(
  split: (floorPlan: FloorPlan, points: Point2D[]) => FloorPlan | null,
) {
  const room = createRoom('room-1', [
    { x: 0, y: 0 },
    { x: 4, y: 0 },
    { x: 4, y: 2 },
    { x: 0, y: 2 },
  ])
  const plan = createPlan([room], [
    createWall('bottom', { x: 0, y: 0 }, { x: 4, y: 0 }, [room.id]),
    createWall('right', { x: 4, y: 0 }, { x: 4, y: 2 }, [room.id]),
    createWall('top', { x: 4, y: 2 }, { x: 0, y: 2 }, [room.id]),
    createWall('left', { x: 0, y: 2 }, { x: 0, y: 0 }, [room.id]),
  ])

  const updated = split(plan, [{ x: 2, y: 0 }, { x: 2, y: 2 }])

  expect(updated?.rooms).toHaveLength(2)
  expect(updated?.rooms.reduce((sum, item) => sum + calculateArea(item.outline), 0)).toBe(8)
}

describe('geometry', () => {
  it('calculates polygon area and returns zero for fewer than three points', () => {
    expect(calculateArea([{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 3 }, { x: 0, y: 3 }])).toBe(12)
    expect(calculateArea([{ x: 0, y: 0 }, { x: 4, y: 0 }])).toBe(0)
  })

  it('compares points using the 0.01 tolerance', () => {
    expect(samePoint({ x: 0, y: 0 }, { x: 0.009, y: 0 })).toBe(true)
    expect(samePoint({ x: 0, y: 0 }, { x: 0.01, y: 0 })).toBe(false)
  })

  it('detects points on and outside a segment', () => {
    expect(pointOnSegment({ x: 2, y: 0 }, { x: 0, y: 0 }, { x: 4, y: 0 })).toBe(true)
    expect(pointOnSegment({ x: 2, y: 1 }, { x: 0, y: 0 }, { x: 4, y: 0 })).toBe(false)
  })

  it('measures collinear overlap and ignores separated parallel segments', () => {
    expect(segmentOverlapLength(
      { x: 0, y: 0 },
      { x: 4, y: 0 },
      { x: 2, y: 0 },
      { x: 5, y: 0 },
    )).toBe(2)
    expect(segmentOverlapLength(
      { x: 0, y: 0 },
      { x: 4, y: 0 },
      { x: 0, y: 1 },
      { x: 4, y: 1 },
    )).toBe(0)
  })
})

describe('wall operations', () => {
  it('merges two collinear walls when the joint has only two incident walls', () => {
    const merged = mergeCollinearWalls([
      createWall('first', { x: 0, y: 0 }, { x: 1, y: 0 }),
      createWall('second', { x: 1, y: 0 }, { x: 2, y: 0 }),
    ])

    expect(merged).toHaveLength(1)
    expect(merged[0].start).toEqual({ x: 0, y: 0 })
    expect(merged[0].end).toEqual({ x: 2, y: 0 })
  })

  it('preserves all walls when a third wall meets the collinear joint', () => {
    const walls = [
      createWall('first', { x: 0, y: 0 }, { x: 1, y: 0 }),
      createWall('second', { x: 1, y: 0 }, { x: 2, y: 0 }),
      createWall('branch', { x: 1, y: 0 }, { x: 1, y: 1 }),
    ]

    expect(mergeCollinearWalls(walls)).toHaveLength(3)
  })

  it('does not subdivide a locked wall when a new open wall touches it', () => {
    const lockedWall = createWall('locked', { x: 0, y: 0 }, { x: 4, y: 0 }, [], true)
    const updated = addOpenWalls(createPlan([], [lockedWall]), [{ x: 2, y: 0 }, { x: 2, y: 2 }])

    expect(updated.walls).toHaveLength(2)
    expect(updated.walls.find((wall) => wall.id === 'locked')).toEqual(lockedWall)
  })
})

describe('room operations', () => {
  it('addRoom splits a 4 by 2 room into two rooms with a total area of 8', () => {
    expectRoomSplit(addRoom)
  })

  it('splitExistingRoom splits a 4 by 2 room into two rooms with a total area of 8', () => {
    expectRoomSplit(splitExistingRoom)
  })

  it('merges two adjacent rooms after deleting their shared wall', () => {
    const first = createRoom('first', [
      { x: 0, y: 0 },
      { x: 2, y: 0 },
      { x: 2, y: 2 },
      { x: 0, y: 2 },
    ])
    const second = createRoom('second', [
      { x: 2, y: 0 },
      { x: 4, y: 0 },
      { x: 4, y: 2 },
      { x: 2, y: 2 },
    ])
    const plan = createPlan([first, second], [
      createWall('shared', { x: 2, y: 0 }, { x: 2, y: 2 }, [first.id, second.id]),
    ])

    const updated = deleteWallAndMergeRooms(plan, 'shared')

    expect(updated.rooms).toHaveLength(1)
    expect(calculateArea(updated.rooms[0].outline)).toBe(8)
  })
})

describe('furniture operations', () => {
  const item: FurnitureItem = {
    id: 'chair',
    name: 'Silla',
    category: 'silla',
    position: [1, 0.4, 2],
    size: [0.5, 0.8, 0.5],
    color: '#ffffff',
    note: '',
    locked: false,
  }

  it('adds furniture immutably to the requested room', () => {
    const room = createRoom('room-1', [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 4 }])
    const plan = createPlan([room])
    const updated = addFurnitureToRoom(plan, room.id, item)

    expect(updated.rooms[0].furniture).toEqual([item])
    expect(plan.rooms[0].furniture).toEqual([])
  })

  it('removes furniture immutably and leaves locked items untouched', () => {
    const other = { ...item, id: 'locked-chair', locked: true }
    const plan = createPlan([{ ...createRoom('room-1', []), furniture: [item, other] }])

    const updated = removeFurnitureFromPlan(plan, item.id)

    expect(updated.rooms[0].furniture.map((entry) => entry.id)).toEqual(['locked-chair'])
    expect(removeFurnitureFromPlan(plan, other.id)).toBe(plan)
    expect(plan.rooms[0].furniture).toEqual([item, other])
  })

  it('replaces furniture in place while keeping the original id and other items', () => {
    const other = { ...item, id: 'other', category: 'mesa' }
    const replacement = { ...item, id: 'detected', name: 'Refrigerador 1', category: 'refrigerador' }
    const room = { ...createRoom('room-1', []), furniture: [item, other] }
    const plan = createPlan([room])

    const updated = applyFurnitureUpdatesInRoom(plan, room.id, [
      { furniture: replacement, replaceId: item.id },
    ])

    expect(updated.rooms[0].furniture.map((entry) => entry.id)).toEqual(['chair', 'other'])
    expect(updated.rooms[0].furniture[0].category).toBe('refrigerador')
    expect(updated.rooms[0].furniture[1]).toBe(other)
    expect(plan.rooms[0].furniture[0]).toBe(item)
  })

  it('adds detected furniture when the matching item is locked', () => {
    const locked = { ...item, locked: true }
    const detected = { ...item, id: 'detected', name: 'Silla 1' }
    const plan = createPlan([{ ...createRoom('room-1', []), furniture: [locked] }])

    const updated = applyFurnitureUpdatesInRoom(plan, 'room-1', [
      { furniture: detected, replaceId: locked.id },
    ])

    expect(updated.rooms[0].furniture.map((entry) => entry.id)).toEqual(['chair', 'detected'])
    expect(updated.rooms[0].furniture[0]).toBe(locked)
  })

  it('moves a furniture center in x/z without changing other items', () => {
    const other = { ...item, id: 'other', position: [3, 0.2, 3] as FurnitureItem['position'] }
    const room = { ...createRoom('room-1', []), furniture: [item, other] }
    const plan = createPlan([room])
    const updated = moveFurnitureInPlan(plan, item.id, [2, item.position[1], 1])

    expect(updated.rooms[0].furniture[0].position).toEqual([2, 0.4, 1])
    expect(updated.rooms[0].furniture[1]).toBe(other)
    expect(plan.rooms[0].furniture[0].position).toEqual(item.position)
  })

  it('does not move locked furniture', () => {
    const locked = { ...item, locked: true }
    const plan = createPlan([{ ...createRoom('room-1', []), furniture: [locked] }])

    expect(moveFurnitureInPlan(plan, locked.id, [2, 0.4, 1])).toBe(plan)
  })

  it('updates furniture attributes immutably', () => {
    const room = { ...createRoom('room-1', []), furniture: [item] }
    const updatedItem = { ...item, color: '#123456', note: 'nota' }
    const updated = updateFurnitureInPlan(createPlan([room]), updatedItem)

    expect(updated.rooms[0].furniture[0]).toEqual(updatedItem)
    expect(room.furniture[0]).toBe(item)
  })
})
