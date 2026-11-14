import { useCallback, useEffect, useRef, useState, type Dispatch } from 'react'
import type { FloorPlan } from '@floorplan/shared'
import type { ProjectRepository, SavedProject } from '../lib/projects/ProjectRepository'
import { projectErrorMessage } from '../lib/projects/projectErrorMessage'
import { classifyPlan, createEmptyFloorPlan, type ProjectAction } from './projectState'

interface UseProjectSaveOptions {
  repository: ProjectRepository
  floorPlan: FloorPlan
  currentProjectId: string | null
  hasUnsavedChanges: boolean
  dispatch: Dispatch<ProjectAction>
  refreshProjects: () => Promise<void>
}

export function useProjectSave({
  repository,
  floorPlan,
  currentProjectId,
  hasUnsavedChanges,
  dispatch,
  refreshProjects,
}: UseProjectSaveOptions) {
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const latestFloorPlanRef = useRef(floorPlan)
  const latestCurrentIdRef = useRef(currentProjectId)
  const pendingSaveRef = useRef<{
    floorPlan: FloorPlan
    projectId: string | null
    sessionId: number
  } | null>(null)
  const saveWorkerRef = useRef<Promise<void> | null>(null)
  const projectSessionRef = useRef(0)
  latestFloorPlanRef.current = floorPlan
  latestCurrentIdRef.current = currentProjectId

  const markSaved = useCallback((savedPlan: FloorPlan, savedProjectId: string) => {
    latestCurrentIdRef.current = savedProjectId
    dispatch({ type: 'saved', snapshot: savedPlan, projectId: savedProjectId })
  }, [dispatch])

  const startSaveWorker = useCallback(() => {
    if (saveWorkerRef.current) return saveWorkerRef.current
    const worker = (async () => {
      while (pendingSaveRef.current) {
        const request = pendingSaveRef.current
        pendingSaveRef.current = null
        if (request.sessionId !== projectSessionRef.current) continue
        const requestProjectId = request.projectId ?? latestCurrentIdRef.current
        if (request.projectId && request.projectId !== latestCurrentIdRef.current) continue
        setIsSaving(true)
        setSaveError(null)
        try {
          const saved = requestProjectId
            ? await repository.save(requestProjectId, request.floorPlan)
            : await repository.create(request.floorPlan)
          if (!requestProjectId && request.sessionId === projectSessionRef.current) {
            latestCurrentIdRef.current = saved.id
            dispatch({ type: 'setProjectId', projectId: saved.id })
          }
          if (
            latestFloorPlanRef.current === request.floorPlan &&
            latestCurrentIdRef.current === saved.id &&
            request.sessionId === projectSessionRef.current
          ) {
            markSaved(request.floorPlan, saved.id)
            setLastSavedAt(new Date(saved.savedAt))
          }
          await refreshProjects()
        } catch (error) {
          setSaveError(projectErrorMessage(error, 'guardar el plano'))
          pendingSaveRef.current = null
          break
        } finally {
          setIsSaving(false)
        }
      }
    })()
    saveWorkerRef.current = worker
    void worker.then(() => {
      if (saveWorkerRef.current === worker) saveWorkerRef.current = null
      if (pendingSaveRef.current) void startSaveWorker()
    })
    return worker
  }, [dispatch, markSaved, refreshProjects, repository])

  const enqueueSave = useCallback((plan: FloorPlan, projectId: string | null) => {
    pendingSaveRef.current = {
      floorPlan: plan,
      projectId,
      sessionId: projectSessionRef.current,
    }
    return startSaveWorker()
  }, [startSaveWorker])

  const saveNow = useCallback(() => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current)
      saveTimerRef.current = null
    }
    return enqueueSave(latestFloorPlanRef.current, latestCurrentIdRef.current)
  }, [enqueueSave])

  useEffect(() => {
    if (!hasUnsavedChanges) return
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    saveTimerRef.current = setTimeout(() => {
      saveTimerRef.current = null
      void enqueueSave(floorPlan, currentProjectId)
    }, 1500)
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    }
  }, [currentProjectId, enqueueSave, floorPlan, hasUnsavedChanges])

  useEffect(() => {
    const warnBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!hasUnsavedChanges) return
      event.preventDefault()
      event.returnValue = ''
    }
    const retryWhenOnline = () => {
      if (hasUnsavedChanges) void saveNow()
    }
    window.addEventListener('beforeunload', warnBeforeUnload)
    window.addEventListener('online', retryWhenOnline)
    return () => {
      window.removeEventListener('beforeunload', warnBeforeUnload)
      window.removeEventListener('online', retryWhenOnline)
    }
  }, [hasUnsavedChanges, saveNow])

  const cancelQueuedSave = useCallback(() => {
    projectSessionRef.current += 1
    pendingSaveRef.current = null
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current)
      saveTimerRef.current = null
    }
  }, [])

  const activateProject = useCallback((project: SavedProject) => {
    cancelQueuedSave()
    latestCurrentIdRef.current = project.id
    const loadedPlan = classifyPlan(project.floorPlan)
    latestFloorPlanRef.current = loadedPlan
    dispatch({ type: 'load', projectId: project.id, floorPlan: loadedPlan })
    setLastSavedAt(new Date(project.savedAt))
    setSaveError(null)
  }, [cancelQueuedSave, dispatch])

  const clearProject = useCallback(() => {
    cancelQueuedSave()
    const empty = createEmptyFloorPlan()
    latestCurrentIdRef.current = null
    latestFloorPlanRef.current = empty
    dispatch({ type: 'load', projectId: null, floorPlan: empty })
    setLastSavedAt(null)
    setSaveError(null)
  }, [cancelQueuedSave, dispatch])

  const saveStatus = saveError
    ? 'Error al guardar · Reintentar'
    : isSaving || hasUnsavedChanges
      ? 'Guardando…'
      : lastSavedAt
        ? 'Guardado'
        : 'Sin cambios'

  return {
    lastSavedAt,
    isSaving,
    saveError,
    saveStatus,
    saveNow,
    activateProject,
    clearProject,
    cancelQueuedSave,
  }
}
