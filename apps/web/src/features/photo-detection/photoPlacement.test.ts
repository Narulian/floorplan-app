import { describe, expect, it } from 'vitest'
import { getBounds, type FurnitureItem, type Point2D, type Room } from '@floorplan/shared'
import { findFurniturePlacements } from './photoPlacement'

const outline: Point2D[] = [
  { x: 0, y: 0 },
  { x: 4, y: 0 },
  { x: 4, y: 4 },
  { x: 0, y: 4 },
]
const bounds = getBounds(outline)

function createRoom(furniture: FurnitureItem[] = []): Room {
  return { id: 'room', name: 'Sala', kind: 'living', outline, furniture }
}

function createFurniture(id: string, position: [number, number, number]): FurnitureItem {
  return {
    id,
    name: 'Silla',
    category: 'silla',
    position,
    size: [0.5, 0.9, 0.5],
    color: '#ffffff',
    note: '',
    locked: false,
  }
}

describe('findFurniturePlacements', () => {
  it('places detections near the position indicated by their image box', () => {
    const placements = findFurniturePlacements(createRoom(), bounds!, [
      { id: 'sofa', categoria: 'sofa', centroNormalizado: [0.2, 0.2] },
      { id: 'tv', categoria: 'tv', centroNormalizado: [0.8, 0.2] },
    ])

    expect(placements).not.toBeNull()
    expect(placements!.get('sofa')!.position[0]).toBeLessThan(placements!.get('tv')!.position[0])
    expect(placements!.get('sofa')!.position[2]).toBeLessThan(2)
    expect(placements!.get('tv')!.position[2]).toBeLessThan(2)
  })

  it('ignores furniture that will be replaced by a detection', () => {
    const existing = createFurniture('old-chair', [0.8, 0.45, 0.8])
    const detections = [
      { id: 'new-chair', categoria: 'silla' as const, centroNormalizado: [0.2, 0.2] as [number, number] },
    ]

    const blocked = findFurniturePlacements(createRoom([existing]), bounds!, detections)
    const replaced = findFurniturePlacements(
      createRoom([existing]),
      bounds!,
      detections,
      new Set(['old-chair']),
    )

    expect(blocked!.get('new-chair')!.position).not.toEqual([0.8, 0.45, 0.8])
    expect(replaced!.get('new-chair')!.position).toEqual([0.8, 0.45, 0.8])
  })

  it('returns null when a detected footprint cannot fit in the room', () => {
    const smallOutline: Point2D[] = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
      { x: 0, y: 1 },
    ]
    const room = { ...createRoom(), outline: smallOutline }

    expect(findFurniturePlacements(room, getBounds(smallOutline)!, [
      { id: 'sofa', categoria: 'sofa' },
    ])).toBeNull()
  })
})
