import { describe, expect, it } from 'vitest'
import type { FloorPlan, Point2D, Room, Wall } from './exampleFloorPlan'
import {
  addOpenWalls,
  addRoom,
  calculateArea,
  deleteWallAndMergeRooms,
  mergeCollinearWalls,
  pointOnSegment,
  samePoint,
  segmentOverlapLength,
  splitExistingRoom,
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
