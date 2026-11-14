import type { FloorPlan } from '@floorplan/shared'

export interface ProjectSummary {
  id: string
  name: string
  savedAt: string
}

export interface SavedProject extends ProjectSummary {
  floorPlan: FloorPlan
}

export interface ProjectRepository {
  list(): Promise<ProjectSummary[]>
  get(id: string): Promise<SavedProject | null>
  create(floorPlan: FloorPlan): Promise<SavedProject>
  save(id: string, floorPlan: FloorPlan): Promise<SavedProject>
  rename(id: string, name: string): Promise<ProjectSummary>
  delete(id: string): Promise<void>
}

export interface LocalProjectSource {
  listSaved(): SavedProject[]
  delete(id: string): void
}
