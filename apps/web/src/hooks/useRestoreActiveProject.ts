import { useEffect, useRef } from 'react'
import { useProject } from '../context/ProjectContext'
import { mostRecentProject } from '../lib/projects/mostRecentProject'
import { isLocalTestMode } from '../lib/projects/projectRepositories'

/**
 * Al entrar directamente en un editor (por URL o recarga), el proveedor arranca
 * sin proyecto activo. Reanuda el más reciente para que Compartir y Guardar
 * apunten a un proyecto real. No hace nada en el modo de prueba local ni si ya
 * hay cambios sin guardar en el plano actual.
 */
export function useRestoreActiveProject() {
  const { currentProjectId, projects, projectsStatus, hasUnsavedChanges, openProject } = useProject()
  const attempted = useRef(false)

  useEffect(() => {
    if (
      attempted.current ||
      isLocalTestMode ||
      currentProjectId ||
      hasUnsavedChanges ||
      projectsStatus !== 'listo'
    ) return

    const project = mostRecentProject(projects)
    if (!project) return

    attempted.current = true
    void openProject(project.id).catch(() => { attempted.current = false })
  }, [currentProjectId, hasUnsavedChanges, openProject, projects, projectsStatus])
}
