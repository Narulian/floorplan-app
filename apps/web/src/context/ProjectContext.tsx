import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react'
import {
  createStudioApartment,
  createTwoBedroomApartment,
  exampleFloorPlan,
  getFloorNames,
  validateName,
  type FloorPlan,
  type FurnitureItem,
  type FurniturePhotoUpdate,
  type Room,
  type Wall,
} from '@floorplan/shared'
import type { ProjectSummary, SavedProject } from '../lib/projects/ProjectRepository'
import { projectErrorMessage } from '../lib/projects/projectErrorMessage'
import {
  importTarget,
  isLocalTestMode,
  legacyProjectSource,
  projectRepository,
} from '../lib/projects/projectRepositories'
import { classifyPlan, createEmptyFloorPlan, projectReducer } from './projectState'
import { useProjectEdits } from './useProjectEdits'
import { useProjectSave } from './useProjectSave'

export type ProjectTemplateId = 'blank-canvas' | 'generic-home' | 'studio-apartment' | 'two-bedroom-apartment'
export type ProjectListStatus = 'cargando' | 'listo' | 'error'

export interface LocalImportResult {
  localId: string
  name: string
  success: boolean
  message: string
}

interface ProjectContextValue {
  floorPlan: FloorPlan
  hasUnsavedChanges: boolean
  canUndo: boolean
  canRedo: boolean
  currentProjectId: string | null
  projects: ProjectSummary[]
  projectsStatus: ProjectListStatus
  projectsError: string | null
  refreshProjects: () => Promise<void>
  hasSavedProject: boolean
  localProjects: SavedProject[]
  isImportingProjects: boolean
  importLocalProjects: (ids?: string[]) => Promise<LocalImportResult[]>
  removeImportedLocalProjects: (ids: string[]) => void
  updateFloorPlan: Dispatch<SetStateAction<FloorPlan>>
  commitFloorPlan: Dispatch<SetStateAction<FloorPlan>>
  recordFloorPlanSnapshot: (snapshot: FloorPlan) => void
  undoFloorPlan: () => void
  redoFloorPlan: () => void
  lastSavedAt: Date | null
  isSaving: boolean
  saveError: string | null
  saveStatus: string
  saveNow: () => Promise<void>
  newProject: () => Promise<boolean>
  openProject: (id: string) => Promise<boolean>
  deleteProjectById: (id: string) => Promise<void>
  duplicateProjectAsFloorTwo: (id: string) => Promise<void>
  renameProjectById: (id: string, name: string) => Promise<void>
  renameCurrentProject: (name: string) => Promise<void>
  loadTemplate: (id: ProjectTemplateId) => Promise<boolean>
  addFurniture: (roomId: string, furniture: FurnitureItem) => void
  applyFurnitureUpdates: (roomId: string, updates: FurniturePhotoUpdate[]) => void
  deleteFurniture: (furnitureId: string) => void
  updateFurniture: (furniture: FurnitureItem) => void
  moveFurniture: (itemId: string, position: [number, number, number]) => void
  updateWallHeight: (height: number) => void
  updateRoomColors: (roomId: Room['id'], colors: Partial<Pick<Room, 'wallColor' | 'floorColor'>>) => void
  updateWallColor: (wallId: Wall['id'], color: string) => void
  updateFloorColor: (roomId: Room['id'], color: string) => void
  standardizeWallColors: (color: string) => void
  standardizeFloorColors: (color: string) => void
  toggleFurnitureLock: (furnitureId: FurnitureItem['id']) => void
  toggleWallLock: (wallId: Wall['id']) => void
  toggleFloorLock: (roomId: Room['id']) => void
}

const ProjectContext = createContext<ProjectContextValue | null>(null)
export function ProjectProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(projectReducer, {
    floorPlan: createEmptyFloorPlan(),
    hasUnsavedChanges: false,
    past: [],
    future: [],
    currentProjectId: null,
  })
  const { floorPlan, hasUnsavedChanges, past, future, currentProjectId } = state
  const [projects, setProjects] = useState<ProjectSummary[]>([])
  const [projectsStatus, setProjectsStatus] = useState<ProjectListStatus>('cargando')
  const [projectsError, setProjectsError] = useState<string | null>(null)
  const [localProjects, setLocalProjects] = useState<SavedProject[]>(() => legacyProjectSource.listSaved())
  const [isImportingProjects, setIsImportingProjects] = useState(false)
  const refreshProjects = useCallback(async () => {
    setProjectsStatus('cargando')
    setProjectsError(null)
    try {
      setProjects(await projectRepository.list())
      setProjectsStatus('listo')
    } catch (error) {
      setProjectsError(projectErrorMessage(error, 'cargar tus proyectos'))
      setProjectsStatus('error')
    }
  }, [])

  useEffect(() => {
    void refreshProjects()
  }, [refreshProjects])

  const refreshLocalProjects = useCallback(
    () => setLocalProjects(legacyProjectSource.listSaved()),
    [],
  )

  const importLocalProjects = useCallback(async (ids?: string[]): Promise<LocalImportResult[]> => {
    setIsImportingProjects(true)
    const results: LocalImportResult[] = []
    try {
      const selectedProjects = ids
        ? localProjects.filter((project) => ids.includes(project.id))
        : localProjects
      for (const project of selectedProjects) {
        try {
          await importTarget.create(project.floorPlan)
          results.push({
            localId: project.id,
            name: project.name,
            success: true,
            message: 'Importado a tu cuenta.',
          })
        } catch (error) {
          results.push({
            localId: project.id,
            name: project.name,
            success: false,
            message: projectErrorMessage(error, 'importar este proyecto'),
          })
        }
      }
      await refreshProjects()
      return results
    } finally {
      setIsImportingProjects(false)
    }
  }, [localProjects, refreshProjects])

  const removeImportedLocalProjects = useCallback((ids: string[]) => {
    for (const id of ids) legacyProjectSource.delete(id)
    refreshLocalProjects()
  }, [refreshLocalProjects])

  const {
    lastSavedAt,
    isSaving,
    saveError,
    saveStatus,
    saveNow,
    activateProject,
    clearProject,
    cancelQueuedSave,
  } = useProjectSave({
    repository: projectRepository,
    floorPlan,
    currentProjectId,
    hasUnsavedChanges,
    dispatch,
    refreshProjects,
  })

  const updateFloorPlan = useCallback<Dispatch<SetStateAction<FloorPlan>>>(
    (update) => dispatch({ type: 'update', update }),
    [],
  )
  const commitFloorPlan = useCallback<Dispatch<SetStateAction<FloorPlan>>>(
    (update) => dispatch({ type: 'commit', update }),
    [],
  )
  const recordFloorPlanSnapshot = useCallback(
    (snapshot: FloorPlan) => dispatch({ type: 'record', snapshot }),
    [],
  )
  const undoFloorPlan = useCallback(() => dispatch({ type: 'undo' }), [])
  const redoFloorPlan = useCallback(() => dispatch({ type: 'redo' }), [])
  const editOperations = useProjectEdits({ updateFloorPlan, commitFloorPlan })

  const confirmDiscard = useCallback(
    () => !hasUnsavedChanges || window.confirm('Se perderá el plano actual sin guardar. ¿Continuar?'),
    [hasUnsavedChanges],
  )

  const newProject = useCallback(async () => {
    if (!confirmDiscard()) return false
    try {
      const empty = await projectRepository.create(createEmptyFloorPlan())
      activateProject(empty)
      await refreshProjects()
      return true
    } catch (error) {
      throw new Error(projectErrorMessage(error, 'crear el proyecto'))
    }
  }, [activateProject, confirmDiscard, refreshProjects])

  const openProject = useCallback(async (id: string) => {
    if (!confirmDiscard()) return false
    const project = await projectRepository.get(id)
    if (!project) throw new Error('Este proyecto ya no existe.')
    activateProject(project)
    return true
  }, [activateProject, confirmDiscard])

  const deleteProjectById = useCallback(async (id: string) => {
    if (currentProjectId === id) cancelQueuedSave()
    await projectRepository.delete(id)
    if (currentProjectId === id) clearProject()
    await refreshProjects()
  }, [cancelQueuedSave, clearProject, currentProjectId, refreshProjects])

  const duplicateProjectAsFloorTwo = useCallback(async (id: string) => {
    const source = await projectRepository.get(id)
    if (!source) throw new Error('Este proyecto ya no existe.')
    const names = getFloorNames(source.name)
    const secondFloor = classifyPlan({
      ...source.floorPlan,
      id: `project-${crypto.randomUUID()}`,
      name: names.secondFloorName,
      level: 2,
    })
    await projectRepository.create(secondFloor)
    try {
      await projectRepository.rename(id, names.firstFloorName)
    } catch (error) {
      await refreshProjects()
      const reason = projectErrorMessage(error, 'renombrar el proyecto')
      throw new Error(`Se creó "${names.secondFloorName}", pero no se pudo renombrar el proyecto original: ${reason}`)
    }
    if (currentProjectId === id) {
      const updatedPlan = { ...floorPlan, name: names.firstFloorName, level: 1 }
      dispatch({ type: 'update', update: updatedPlan })
    }
    await refreshProjects()
  }, [currentProjectId, dispatch, floorPlan, refreshProjects])

  const renameProjectById = useCallback(async (id: string, name: string) => {
    const validationError = validateName(name)
    if (validationError) throw new Error(validationError)
    const normalizedName = name.trim()
    const renamed = await projectRepository.rename(id, normalizedName)
    if (currentProjectId === id) {
      const updatedPlan = {
        ...floorPlan,
        name: normalizedName,
        level: levelFromName(normalizedName),
      }
      dispatch({ type: 'update', update: updatedPlan })
    }
    setProjects((current) => current.map((project) => project.id === id ? renamed : project))
  }, [currentProjectId, dispatch, floorPlan])

  const renameCurrentProject = useCallback(async (name: string) => {
    if (!currentProjectId) return
    await renameProjectById(currentProjectId, name)
  }, [currentProjectId, renameProjectById])

  const loadTemplate = useCallback(async (id: ProjectTemplateId) => {
    if (!confirmDiscard()) return false
    const floorPlan = classifyPlan(
      id === 'blank-canvas'
        ? createEmptyFloorPlan()
        : id === 'generic-home'
          ? exampleFloorPlan
          : id === 'studio-apartment'
            ? createStudioApartment()
            : createTwoBedroomApartment(),
    )
    const project = await projectRepository.create(floorPlan)
    activateProject(project)
    await refreshProjects()
    return true
  }, [activateProject, confirmDiscard, refreshProjects])

  const canUndo = past.length > 0
  const canRedo = future.length > 0
  const value = useMemo<ProjectContextValue>(() => ({
    floorPlan,
    hasUnsavedChanges,
    canUndo: past.length > 0,
    canRedo: future.length > 0,
    currentProjectId,
    projects,
    projectsStatus,
    projectsError,
    refreshProjects,
    hasSavedProject: projects.length > 0,
    localProjects: isLocalTestMode ? [] : localProjects,
    isImportingProjects,
    importLocalProjects,
    removeImportedLocalProjects,
    updateFloorPlan,
    commitFloorPlan,
    recordFloorPlanSnapshot,
    undoFloorPlan,
    redoFloorPlan,
    lastSavedAt,
    isSaving,
    saveError,
    saveStatus,
    saveNow,
    newProject,
    openProject,
    deleteProjectById,
    duplicateProjectAsFloorTwo,
    renameProjectById,
    renameCurrentProject,
    loadTemplate,
    ...editOperations,
  }), [
    canUndo,
    canRedo,
    currentProjectId,
    deleteProjectById,
    duplicateProjectAsFloorTwo,
    floorPlan,
    hasUnsavedChanges,
    importLocalProjects,
    isImportingProjects,
    isSaving,
    lastSavedAt,
    loadTemplate,
    localProjects,
    newProject,
    openProject,
    projects,
    projectsError,
    projectsStatus,
    recordFloorPlanSnapshot,
    refreshProjects,
    redoFloorPlan,
    removeImportedLocalProjects,
    renameCurrentProject,
    renameProjectById,
    saveError,
    saveNow,
    saveStatus,
    undoFloorPlan,
    updateFloorPlan,
    commitFloorPlan,
    editOperations,
  ])

  return <ProjectContext.Provider value={value}>{children}</ProjectContext.Provider>
}

function levelFromName(name: string): number {
  const match = name.match(/[—–-]\s*Piso\s+(\d+)$/i)
  return match ? Number(match[1]) || 1 : 1
}

export function useProject(): ProjectContextValue {
  const project = useContext(ProjectContext)
  if (!project) throw new Error('useProject debe usarse dentro de ProjectProvider')
  return project
}
