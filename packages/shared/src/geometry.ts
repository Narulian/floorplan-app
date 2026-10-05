import type { Point2D } from './exampleFloorPlan'

export interface Bounds2D {
  minX: number
  minY: number
  maxX: number
  maxY: number
}

export function getBounds(points: Point2D[]): Bounds2D | null {
  if (points.length === 0) return null

  return points.reduce<Bounds2D>((bounds, point) => ({
    minX: Math.min(bounds.minX, point.x),
    minY: Math.min(bounds.minY, point.y),
    maxX: Math.max(bounds.maxX, point.x),
    maxY: Math.max(bounds.maxY, point.y),
  }), {
    minX: points[0].x,
    minY: points[0].y,
    maxX: points[0].x,
    maxY: points[0].y,
  })
}
