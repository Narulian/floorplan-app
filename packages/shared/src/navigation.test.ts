import { describe, expect, it } from 'vitest'
import type { Wall } from './exampleFloorPlan'
import { resolveMovement } from './index'

function wall(start: Wall['start'], end: Wall['end']): Wall {
  return {
    id: `${start.x}-${start.y}-${end.x}-${end.y}`,
    start,
    end,
    thicknessMeters: 0.1,
    heightMeters: 2.3,
    roomIds: [],
    locked: false,
  }
}

describe('first-person wall collision', () => {
  it('does not cross a wall, including when a movement step is long', () => {
    const result = resolveMovement({ x: 0.5, y: 0 }, { x: 1.5, y: 0 }, [wall({ x: 1, y: -2 }, { x: 1, y: 2 })], 0.25)
    expect(result.x).toBeLessThanOrEqual(0.70001)
  })

  it('slides along a wall while moving diagonally', () => {
    const result = resolveMovement({ x: 0.5, y: 0 }, { x: 1.5, y: 1 }, [wall({ x: 1, y: -2 }, { x: 1, y: 2 })], 0.25)
    expect(result.x).toBeLessThanOrEqual(0.70001)
    expect(result.y).toBeGreaterThan(0.8)
  })

  it('crosses an opening between separate wall segments', () => {
    const walls = [
      wall({ x: 1, y: -2 }, { x: 1, y: -0.5 }),
      wall({ x: 1, y: 0.5 }, { x: 1, y: 2 }),
    ]
    const result = resolveMovement({ x: 0.5, y: 0 }, { x: 1.5, y: 0 }, walls, 0.25)
    expect(result.x).toBeGreaterThan(1.4)
  })
})