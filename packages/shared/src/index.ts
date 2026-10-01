export * from './normativa'

export interface Point2D {
  x: number
  y: number
}

export interface Wall {
  id: string
  start: Point2D
  end: Point2D
  thicknessMeters: number
  heightMeters: number
}

export interface PlanSummary {
  id: string
  name: string
  areaSquareMeters: number
}
