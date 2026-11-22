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

  it('anchors kitchen items to the back wall and keeps the photo order', () => {
    const placements = findFurniturePlacements(createRoom(), bounds!, [
      { id: 'campana', categoria: 'campana', centroNormalizado: [0.25, 0.3], nivel: 'pared', profundidad: 'fondo' },
      { id: 'estufa', categoria: 'estufa', centroNormalizado: [0.25, 0.6], nivel: 'suelo', profundidad: 'fondo' },
      { id: 'mueble', categoria: 'mueble', centroNormalizado: [0.65, 0.4], nivel: 'suelo', profundidad: 'fondo' },
      { id: 'microondas', categoria: 'microondas', centroNormalizado: [0.72, 0.35], nivel: 'encimera', profundidad: 'fondo' },
    ])

    expect(placements).not.toBeNull()
    const placed = placements!
    expect(placed.get('campana')!.position[2]).toBeLessThan(0.6)
    expect(placed.get('estufa')!.position[2]).toBeLessThan(0.6)
    expect(placed.get('microondas')!.position[2]).toBeLessThan(0.6)
    expect(placed.get('campana')!.position[1]).toBeGreaterThan(placed.get('estufa')!.position[1])
    expect(placed.get('microondas')!.position[1]).toBeGreaterThan(0.92)
    expect(Math.abs(placed.get('campana')!.position[0] - placed.get('estufa')!.position[0])).toBeLessThan(0.3)
    expect(placed.get('campana')!.position[0]).toBeLessThan(placed.get('mueble')!.position[0])
    expect(placed.get('mueble')!.position[0]).toBeLessThan(placed.get('microondas')!.position[0])
  })

  it('keeps the kitchen module on the floor with the microwave at counter height', () => {
    const placements = findFurniturePlacements(createRoom(), bounds!, [
      { id: 'module', categoria: 'modulo-cocina', centroNormalizado: [0.66, 0.45], nivel: 'suelo', profundidad: 'fondo' },
      { id: 'microondas', categoria: 'microondas', centroNormalizado: [0.78, 0.35], nivel: 'encimera', profundidad: 'fondo' },
    ])

    expect(placements).not.toBeNull()
    const placed = placements!
    expect(placed.get('module')!.size).toEqual([1.6, 2.2, 0.6])
    expect(placed.get('module')!.position[1]).toBeCloseTo(1.1)
    expect(placed.get('microondas')!.position[1]).toBeGreaterThan(0.92)
    expect(placed.get('microondas')!.position[1]).toBeLessThan(placed.get('module')!.position[1])
    expect(placed.get('module')!.position[0]).toBeLessThan(placed.get('microondas')!.position[0])
    expect(Math.abs(placed.get('module')!.position[0] - placed.get('microondas')!.position[0])).toBeLessThan(1)
    expect(Math.max(...[...placed.values()].map((item) => item.position[2]))).toBeLessThan(1)
  })

  it('anchors openings to their declared wall and rotates side walls', () => {
    const placements = findFurniturePlacements(createRoom(), bounds!, [
      {
        id: 'ventana',
        categoria: 'ventana',
        centroNormalizado: [0.15, 0.3],
        nivel: 'pared',
        profundidad: 'fondo',
        pared: 'izquierda',
      },
      {
        id: 'puerta',
        categoria: 'puerta',
        centroNormalizado: [0.8, 0.5],
        nivel: 'pared',
        profundidad: 'fondo',
        pared: 'frente',
      },
    ])

    expect(placements).not.toBeNull()
    const placed = placements!
    expect(placed.get('ventana')!.position[0]).toBeLessThan(1)
    expect(placed.get('ventana')!.rotation).toBeCloseTo(Math.PI / 2)
    expect(placed.get('ventana')!.position[1]).toBeCloseTo(1.5)
    expect(placed.get('puerta')!.position[2]).toBeGreaterThan(3.5)
    expect(placed.get('puerta')!.rotation).toBeCloseTo(Math.PI)
    expect(placed.get('puerta')!.position[1]).toBeCloseTo(1.025)
  })

  it('places objects declared as foreground away from the back wall', () => {
    const placements = findFurniturePlacements(createRoom(), bounds!, [
      { id: 'sofa', categoria: 'sofa', centroNormalizado: [0.5, 0.8], nivel: 'suelo', profundidad: 'primero' },
    ])

    expect(placements!.get('sofa')!.position[2]).toBeGreaterThan(3)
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
