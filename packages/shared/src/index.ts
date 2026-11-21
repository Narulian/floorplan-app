export * from './normativa'
export * from './exampleFloorPlan'
export * from './geometry'
export * from './floorplan'
export * from './roomClassification'
export * from './photoFurniture'
export * from './projectNames'
export * from './authValidation'

export interface PlanSummary {
  id: string
  name: string
  areaSquareMeters: number
}
