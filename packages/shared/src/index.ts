export * from './normativa'
export * from './exampleFloorPlan'
export * from './geometry'
export * from './floorplan'
export * from './roomClassification'
export * from './projectNames'

export interface PlanSummary {
  id: string
  name: string
  areaSquareMeters: number
}
