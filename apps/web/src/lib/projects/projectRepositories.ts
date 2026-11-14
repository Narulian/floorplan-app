import { ApiProjectRepository } from './ApiProjectRepository'
import { LocalStorageProjectRepository } from './LocalStorageProjectRepository'
import type { LocalProjectSource, ProjectRepository } from './ProjectRepository'

export const isLocalTestMode = import.meta.env.DEV && import.meta.env.VITE_AUTH_MODE === 'test'

const localRepository = new LocalStorageProjectRepository()
const apiRepository = new ApiProjectRepository()

export const projectRepository: ProjectRepository = isLocalTestMode
  ? localRepository
  : apiRepository
export const legacyProjectSource: LocalProjectSource = localRepository
export const importTarget: Pick<ProjectRepository, 'create'> = apiRepository
