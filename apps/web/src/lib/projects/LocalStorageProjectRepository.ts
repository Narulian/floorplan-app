import type { FloorPlan } from '@floorplan/shared'
import {
  deleteProject,
  getProject,
  listProjects,
  renameProject,
  upsertProject,
  type SavedProject,
} from '../projectStorage'
import type { LocalProjectSource, ProjectRepository, ProjectSummary } from './ProjectRepository'

function summary(project: SavedProject): ProjectSummary {
  return { id: project.id, name: project.name, savedAt: project.savedAt }
}

export class LocalStorageProjectRepository implements ProjectRepository, LocalProjectSource {
  listSaved(): SavedProject[] {
    return listProjects()
  }

  async list(): Promise<ProjectSummary[]> {
    return listProjects().map(summary)
  }

  async get(id: string): Promise<SavedProject | null> {
    return getProject(id)
  }

  async create(floorPlan: FloorPlan): Promise<SavedProject> {
    const project: SavedProject = {
      id: floorPlan.id,
      name: floorPlan.name,
      savedAt: new Date().toISOString(),
      floorPlan,
    }
    upsertProject(project)
    return project
  }

  async save(id: string, floorPlan: FloorPlan): Promise<SavedProject> {
    const project: SavedProject = {
      id,
      name: floorPlan.name,
      savedAt: new Date().toISOString(),
      floorPlan,
    }
    upsertProject(project)
    return project
  }

  async rename(id: string, name: string): Promise<ProjectSummary> {
    renameProject(id, name)
    const project = getProject(id)
    if (!project) throw new Error('Este proyecto ya no existe.')
    return summary(project)
  }

  async delete(id: string): Promise<void> {
    deleteProject(id)
  }
}
