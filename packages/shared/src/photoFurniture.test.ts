import { describe, expect, it } from 'vitest'
import type { FurnitureItem } from './exampleFloorPlan'
import {
  COCO_TO_PHOTO_CATEGORY,
  filterOverlappingDetections,
  getCocoMinimumConfidence,
  getPhotoFurnitureCategory,
  getPhotoFurnitureMatchKey,
  getPhotoFurnitureSize,
  matchPhotoFurnitureDetections,
} from './index'

function makeFurniture(id: string, category: string, locked = false): FurnitureItem {
  return {
    id,
    name: category,
    category,
    position: [1, 0.4, 1],
    size: [0.5, 0.8, 0.5],
    color: '#ffffff',
    note: '',
    locked,
  }
}

describe('photo furniture catalog', () => {
  it('maps the COCO classes used for the reported failures', () => {
    expect(COCO_TO_PHOTO_CATEGORY.refrigerator).toBe('refrigerador')
    expect(COCO_TO_PHOTO_CATEGORY.microwave).toBe('microondas')
    expect(COCO_TO_PHOTO_CATEGORY.oven).toBe('horno')
    expect(COCO_TO_PHOTO_CATEGORY.sink).toBe('fregadero')
    expect(COCO_TO_PHOTO_CATEGORY.vase).toBe('florero')
    expect(COCO_TO_PHOTO_CATEGORY['potted plant']).toBe('florero')
    expect(COCO_TO_PHOTO_CATEGORY.bed).toBe('cama')
  })

  it('ignores small COCO objects instead of creating generic cubes', () => {
    expect(getPhotoFurnitureCategory('bottle')).toBeNull()
    expect(getPhotoFurnitureCategory('wine glass')).toBeNull()
    expect(getPhotoFurnitureCategory('cup')).toBeNull()
    expect(getPhotoFurnitureCategory('fork')).toBeNull()
    expect(getPhotoFurnitureCategory('cell phone')).toBeNull()
    expect(getPhotoFurnitureCategory('microwave')).toBe('microondas')
  })

  it('uses higher confidence thresholds for easily confused classes', () => {
    expect(getCocoMinimumConfidence('refrigerator')).toBeGreaterThan(getCocoMinimumConfidence('chair'))
    expect(getCocoMinimumConfidence('microwave')).toBeGreaterThan(getCocoMinimumConfidence('chair'))
    expect(getCocoMinimumConfidence('chair')).toBe(0.5)
  })

  it('returns realistic footprints with depth and width in the right order', () => {
    expect(getPhotoFurnitureSize('cama')).toEqual([1.5, 0.42, 2])
    expect(getPhotoFurnitureSize('refrigerador')).toEqual([0.7, 2, 0.75])
    expect(getPhotoFurnitureSize('microondas')).toEqual([0.6, 0.35, 0.4])
    expect(getPhotoFurnitureSize('fregadero')).toEqual([0.8, 0.2, 0.5])
    expect(getPhotoFurnitureSize('encimera')).toEqual([1.8, 0.92, 0.65])
    expect(getPhotoFurnitureSize('ventana')).toEqual([1.2, 1.2, 0.12])
    expect(getPhotoFurnitureSize('puerta')).toEqual([0.9, 2.05, 0.12])
    expect(getPhotoFurnitureSize('modulo-cocina')).toEqual([1.6, 2.2, 0.6])
    expect(getPhotoFurnitureSize('mueble')).toEqual([0.9, 1.9, 0.55])
    expect(getPhotoFurnitureSize('florero')).toEqual([0.3, 0.5, 0.3])
  })

  it('maps free-form kitchen labels to the new categories', () => {
    expect(getPhotoFurnitureMatchKey({ category: '', name: 'isla de cocina' })).toBe('encimera')
    expect(getPhotoFurnitureMatchKey({ category: '', name: 'encimera' })).toBe('encimera')
    expect(getPhotoFurnitureMatchKey({ category: '', name: 'mueble modular con hueco para microondas' })).toBe('modulo-cocina')
    expect(getPhotoFurnitureMatchKey({ category: '', name: 'armario a medida' })).toBe('mueble')
    expect(getPhotoFurnitureMatchKey({ category: '', name: 'ventana lateral' })).toBe('ventana')
    expect(getPhotoFurnitureMatchKey({ category: '', name: 'puerta de entrada' })).toBe('puerta')
    expect(getPhotoFurnitureMatchKey({ category: '', name: 'alacena' })).toBe('alacena')
    expect(getPhotoFurnitureMatchKey({ category: '', name: 'frasco de especias' })).toBeNull()
  })

  it('matches detections with unlocked furniture of the same type', () => {
    const existing = [
      makeFurniture('old-chair', 'silla'),
      makeFurniture('old-bed', 'cama matrimonio'),
      makeFurniture('old-microwave', 'microondas'),
      makeFurniture('locked-bed', 'cama', true),
    ]
    const detections = [
      { id: 'new-bed', categoria: 'cama' as const, confianza: 0.9 },
      { id: 'new-chair', categoria: 'silla' as const, confianza: 0.7 },
      { id: 'new-microwave', categoria: 'microondas' as const, confianza: 0.8 },
      { id: 'new-vase', categoria: 'florero' as const, confianza: 0.8 },
    ]

    expect(matchPhotoFurnitureDetections(detections, existing)).toEqual([
      { detectionId: 'new-bed', replaceId: 'old-bed' },
      { detectionId: 'new-chair', replaceId: 'old-chair' },
      { detectionId: 'new-microwave', replaceId: 'old-microwave' },
      { detectionId: 'new-vase' },
    ])
  })

  it('keeps the most confident prediction when two boxes overlap heavily', () => {
    const detections = [
      { id: 'low', bbox: [0, 0, 100, 100] as [number, number, number, number], confianza: 0.6 },
      { id: 'high', bbox: [2, 2, 98, 98] as [number, number, number, number], confianza: 0.9 },
      { id: 'far', bbox: [300, 300, 50, 50] as [number, number, number, number], confianza: 0.7 },
    ]

    expect(filterOverlappingDetections(detections).map((item) => item.id)).toEqual(['high', 'far'])
  })
})
