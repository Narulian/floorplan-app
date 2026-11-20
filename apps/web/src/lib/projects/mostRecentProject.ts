import type { ProjectSummary } from './ProjectRepository'

export function mostRecentProject(projects: ProjectSummary[]): ProjectSummary | null {
  if (projects.length === 0) return null
  return [...projects].sort((a, b) => {
    const bySavedAt = b.savedAt.localeCompare(a.savedAt)
    return bySavedAt !== 0 ? bySavedAt : a.id.localeCompare(b.id)
  })[0]
}
