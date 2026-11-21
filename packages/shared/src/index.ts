export * from './normativa.js'
export * from './exampleFloorPlan.js'
export * from './geometry.js'
export * from './floorplan/index.js'
export * from './roomClassification.js'
export * from './photoFurniture.js'
export * from './photoAnalysis.js'
export * from './projectNames.js'
export * from './authValidation.js'

export interface PlanSummary {
  id: string
  name: string
  areaSquareMeters: number
}
