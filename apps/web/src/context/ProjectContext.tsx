import { createContext, useCallback, useContext, useEffect, useRef, useState, useReducer, type Dispatch, type ReactNode, type SetStateAction } from 'react'
import { addFurnitureToRoom, createStudioApartment, createTwoBedroomApartment, detectRoomType, exampleFloorPlan, getRoomKindFromType, getWallColor, moveFurnitureInPlan, updateFurnitureInPlan, type FloorPlan, type FurnitureItem, type Room, type Wall } from '@floorplan/shared'
import { deleteProject, duplicateProjectAsFloorTwo, getCurrentProjectId, getProject, listProjects, renameProject, setCurrentProjectId, upsertProject, type SavedProject } from '../lib/projectStorage'

export type ProjectTemplateId = 'blank-canvas' | 'generic-home' | 'studio-apartment' | 'two-bedroom-apartment'

interface ProjectContextValue {
  floorPlan: FloorPlan
  hasUnsavedChanges: boolean
  canUndo: boolean
  canRedo: boolean
  currentProjectId: string | null
  projects: SavedProject[]
  hasSavedProject: boolean
  updateFloorPlan: Dispatch<SetStateAction<FloorPlan>>
  commitFloorPlan: Dispatch<SetStateAction<FloorPlan>>
  recordFloorPlanSnapshot: (snapshot: FloorPlan) => void
  undoFloorPlan: () => void
  redoFloorPlan: () => void
  markSaved: () => void
  lastSavedAt: Date | null
  isSaving: boolean
  saveError: string | null
  saveNow: () => void
  newProject: () => void
  openProject: (id: string) => void
  deleteProjectById: (id: string) => void
  duplicateProjectAsFloorTwo: (id: string) => void
  renameCurrentProject: (name: string) => void
  loadTemplate: (id: ProjectTemplateId) => boolean
  addFurniture: (roomId: string, furniture: FurnitureItem) => void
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

interface ProjectState {
  floorPlan: FloorPlan
  hasUnsavedChanges: boolean
  past: FloorPlan[]
  future: FloorPlan[]
  currentProjectId: string | null
}

type ProjectAction =
  | { type: 'update'; update: SetStateAction<FloorPlan> }
  | { type: 'commit'; update: SetStateAction<FloorPlan> }
  | { type: 'record'; snapshot: FloorPlan }
  | { type: 'saved' }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'load'; floorPlan: FloorPlan }
  | { type: 'setCurrent'; id: string | null }

function projectReducer(state: ProjectState, action: ProjectAction): ProjectState {
  if (action.type === 'load') {
    return { floorPlan: action.floorPlan, hasUnsavedChanges: false, past: [], future: [], currentProjectId: state.currentProjectId }
  }
  if (action.type === 'setCurrent') {
    return { ...state, currentProjectId: action.id }
  }
  if (action.type === 'record') {
    return { ...state, past: [...state.past, action.snapshot].slice(-100), future: [] }
  }
  if (action.type === 'saved') {
    return state.hasUnsavedChanges ? { ...state, hasUnsavedChanges: false } : state
  }
  if (action.type === 'undo') {
    const previous = state.past[state.past.length - 1]
    if (!previous) return state
    return { floorPlan: previous, hasUnsavedChanges: true, past: state.past.slice(0, -1), future: [...state.future, state.floorPlan], currentProjectId: state.currentProjectId }
  }
  if (action.type === 'redo') {
    const next = state.future[state.future.length - 1]
    if (!next) return state
    return { floorPlan: next, hasUnsavedChanges: true, past: [...state.past, state.floorPlan].slice(-100), future: state.future.slice(0, -1), currentProjectId: state.currentProjectId }
  }
  const floorPlan = typeof action.update === 'function' ? action.update(state.floorPlan) : action.update
  return floorPlan === state.floorPlan
    ? state
    : { floorPlan, hasUnsavedChanges: true, past: action.type === 'commit' ? [...state.past, state.floorPlan].slice(-100) : state.past, future: [], currentProjectId: state.currentProjectId }
}

function createEmptyFloorPlan(): FloorPlan {
  return { id: `project-${crypto.randomUUID()}`, name: 'Proyecto nuevo', level: 1, rooms: [], walls: [], wallHeightMeters: 2.3 }
}

function classifyRoom(room: Room): Room {
  const type = detectRoomType(room.furniture)
  return { ...room, type, kind: getRoomKindFromType(type) }
}

function classifyPlan(floorPlan: FloorPlan): FloorPlan {
  return { ...floorPlan, rooms: floorPlan.rooms.map(classifyRoom) }
}

export function ProjectProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(projectReducer, undefined, () => {
    // readStore (con migración) se invoca a través de listProjects/getProject.
    const storeProjects = listProjects()
    const cid = getCurrentProjectId()
    let initialFloorPlan = createEmptyFloorPlan()
    let initialCurrentId: string | null = null
    const candidate = cid ? getProject(cid) : (storeProjects.length ? storeProjects[0] : null)
    if (candidate) {
      try { initialFloorPlan = classifyPlan(candidate.floorPlan); initialCurrentId = candidate.id } catch { initialFloorPlan = createEmptyFloorPlan() }
    }
    return { floorPlan: initialFloorPlan, hasUnsavedChanges: false, past: [], future: [], currentProjectId: initialCurrentId }
  })
  const { floorPlan, hasUnsavedChanges, past, future, currentProjectId } = state
  const [projects, setProjects] = useState<SavedProject[]>(() => listProjects())
  const refreshProjects = useCallback(() => { setProjects(listProjects()) }, [])
  const [hasSavedProject, setHasSavedProject] = useState<boolean>(() => listProjects().length > 0)
  useEffect(() => { setHasSavedProject(projects.length > 0) }, [projects])
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(() => {
    if (!currentProjectId) return null
    const p = getProject(currentProjectId)
    return p ? new Date(p.savedAt) : null
  })
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const latestFloorPlanRef = useRef<FloorPlan>(floorPlan)
  latestFloorPlanRef.current = floorPlan
  const latestCurrentIdRef = useRef<string | null>(currentProjectId)
  latestCurrentIdRef.current = currentProjectId

  const persistNow = useCallback((plan: FloorPlan) => {
    setIsSaving(true)
    setSaveError(null)
    try {
      const id = latestCurrentIdRef.current
      if (id) {
        // Actualizar proyecto existente
        const existing = getProject(id)
        upsertProject({ id, name: plan.name, savedAt: new Date().toISOString(), floorPlan: plan })
        setLastSavedAt(new Date())
      } else {
        // Crear nuevo proyecto en la lista (solo si hay cambios o no está vacío)
        const newId = plan.id
        upsertProject({ id: newId, name: plan.name, savedAt: new Date().toISOString(), floorPlan: plan })
        dispatch({ type: 'setCurrent', id: newId })
        latestCurrentIdRef.current = newId
        setLastSavedAt(new Date())
      }
      refreshProjects()
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error desconocido al guardar'
      setSaveError(message)
      console.warn('Autosave falló:', error)
    } finally {
      setIsSaving(false)
    }
  }, [refreshProjects])

  const shouldSave = hasUnsavedChanges || currentProjectId !== null

  const saveNow = useCallback(() => {
    if (saveTimerRef.current) { clearTimeout(saveTimerRef.current); saveTimerRef.current = null }
    persistNow(latestFloorPlanRef.current)
  }, [persistNow])

  useEffect(() => {
    if (!shouldSave) return
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    setIsSaving(true)
    saveTimerRef.current = setTimeout(() => { persistNow(floorPlan) }, 500)
    return () => { if (saveTimerRef.current) clearTimeout(saveTimerRef.current) }
  }, [floorPlan, persistNow, shouldSave])

  useEffect(() => {
    const flush = () => {
      if (saveTimerRef.current) { clearTimeout(saveTimerRef.current); saveTimerRef.current = null }
      if (!shouldSave) return
      try { persistNow(latestFloorPlanRef.current) } catch { /* ignorar */ }
    }
    const handleVisibility = () => { if (document.visibilityState === 'hidden') flush() }
    window.addEventListener('beforeunload', flush)
    window.addEventListener('pagehide', flush)
    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      window.removeEventListener('beforeunload', flush)
      window.removeEventListener('pagehide', flush)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [persistNow, shouldSave])

  const updateFloorPlan = useCallback<Dispatch<SetStateAction<FloorPlan>>>((update) => { dispatch({ type: 'update', update }) }, [])
  const commitFloorPlan = useCallback<Dispatch<SetStateAction<FloorPlan>>>((update) => { dispatch({ type: 'commit', update }) }, [])
  const recordFloorPlanSnapshot = useCallback((snapshot: FloorPlan) => { dispatch({ type: 'record', snapshot }) }, [])
  const undoFloorPlan = useCallback(() => dispatch({ type: 'undo' }), [])
  const redoFloorPlan = useCallback(() => dispatch({ type: 'redo' }), [])
  const markSaved = useCallback(() => dispatch({ type: 'saved' }), [])
  const newProject = useCallback(() => {
    if (hasUnsavedChanges && !window.confirm('Se perderá el plano actual sin guardar. ¿Continuar?')) return
    const empty = createEmptyFloorPlan()
    const id = empty.id
    upsertProject({ id, name: empty.name, savedAt: new Date().toISOString(), floorPlan: empty })
    refreshProjects()
    dispatch({ type: 'setCurrent', id })
    latestCurrentIdRef.current = id
    dispatch({ type: 'load', floorPlan: empty })
    setLastSavedAt(new Date())
    setSaveError(null)
    setHasSavedProject(true)
  }, [hasUnsavedChanges, refreshProjects])
  const openProject = useCallback((id: string) => {
    const p = getProject(id)
    if (!p) return
    if (hasUnsavedChanges && !window.confirm('Se perderá el plano actual sin guardar. ¿Continuar?')) return
    dispatch({ type: 'setCurrent', id })
    latestCurrentIdRef.current = id
    dispatch({ type: 'load', floorPlan: classifyPlan(p.floorPlan) })
    setLastSavedAt(new Date(p.savedAt))
    setSaveError(null)
  }, [hasUnsavedChanges])
  const deleteProjectById = useCallback((id: string) => {
    if (!window.confirm('¿Eliminar este proyecto guardado?')) return
    deleteProject(id)
    refreshProjects()
    if (currentProjectId === id) {
      const remaining = listProjects()
      if (remaining.length) {
        openProject(remaining[0].id)
      } else {
        dispatch({ type: 'setCurrent', id: null })
        latestCurrentIdRef.current = null
        dispatch({ type: 'load', floorPlan: createEmptyFloorPlan() })
        setLastSavedAt(null)
        setSaveError(null)
      }
    }
  }, [currentProjectId, openProject, newProject, refreshProjects])
  const duplicateProjectToSecondFloor = useCallback((id: string) => {
    const copy = duplicateProjectAsFloorTwo(id)
    if (!copy) return
    if (currentProjectId === id) {
      const source = getProject(id)
      if (source && floorPlan.name !== source.name) {
        dispatch({ type: 'update', update: (current) => ({ ...current, name: source.name }) })
        dispatch({ type: 'saved' })
      }
    }
    refreshProjects()
  }, [currentProjectId, floorPlan.name, refreshProjects])
  const renameCurrentProject = useCallback((name: string) => {
    if (!currentProjectId) return
    renameProject(currentProjectId, name)
    dispatch({ type: 'update', update: (fp) => ({ ...fp, name }) })
    refreshProjects()
  }, [currentProjectId, refreshProjects])
  const loadTemplate = useCallback((id: ProjectTemplateId): boolean => {
    if (hasUnsavedChanges && !window.confirm('Se perderá el plano actual. ¿Quieres continuar?')) return false
    const floorPlan = id === 'blank-canvas'
      ? createEmptyFloorPlan()
      : id === 'generic-home'
        ? exampleFloorPlan
        : id === 'studio-apartment'
          ? createStudioApartment()
          : createTwoBedroomApartment()
    dispatch({ type: 'setCurrent', id: null })
    latestCurrentIdRef.current = null
    dispatch({ type: 'load', floorPlan: classifyPlan(floorPlan) })
    return true
  }, [hasUnsavedChanges])
  const addFurniture = (roomId: string, furniture: FurnitureItem) => { commitFloorPlan((current) => { const next = addFurnitureToRoom(current, roomId, furniture); return next === current ? current : classifyPlan(next) }) }
  const updateFurniture = (furniture: FurnitureItem) => { commitFloorPlan((current) => classifyPlan(updateFurnitureInPlan(current, furniture))) }
  const moveFurniture = (itemId: string, position: [number, number, number]) => { updateFloorPlan((current) => classifyPlan(moveFurnitureInPlan(current, itemId, position))) }
  const updateWallHeight = (height: number) => { commitFloorPlan((current) => current.wallHeightMeters === height ? current : { ...current, wallHeightMeters: height }) }
  const updateRoomColors = (roomId: Room['id'], colors: Partial<Pick<Room, 'wallColor' | 'floorColor'>>) => {
    commitFloorPlan((current) => {
      const targetRoom = current.rooms.find((room) => room.id === roomId)
      if (!targetRoom) return current
      return { ...current, rooms: current.rooms.map((room) => room.id === roomId ? { ...room, ...colors, ...(room.floorLocked ? { floorColor: room.floorColor } : {}) } : room), walls: colors.wallColor === undefined ? current.walls : current.walls.map((wall) => { if (!wall.roomIds.includes(roomId)) return wall; if (wall.locked) return { ...wall, color: wall.color ?? getWallColor(wall, current.rooms) }; return { ...wall, color: colors.wallColor } }) }
    })
  }
  const updateWallColor = (wallId: Wall['id'], color: string) => { commitFloorPlan((current) => { const wall = current.walls.find((item) => item.id === wallId); if (!wall || wall.locked) return current; return { ...current, walls: current.walls.map((item) => item.id === wallId ? { ...item, color } : item) } }) }
  const updateFloorColor = (roomId: Room['id'], color: string) => { commitFloorPlan((current) => { const room = current.rooms.find((item) => item.id === roomId); if (!room || room.floorLocked) return current; return { ...current, rooms: current.rooms.map((item) => item.id === roomId ? { ...item, floorColor: color } : item) } }) }
  const standardizeWallColors = (color: string) => { commitFloorPlan((current) => ({ ...current, walls: current.walls.map((wall) => wall.locked ? wall : { ...wall, color }) })) }
  const standardizeFloorColors = (color: string) => { commitFloorPlan((current) => ({ ...current, rooms: current.rooms.map((room) => room.floorLocked ? room : { ...room, floorColor: color }) })) }
  const toggleWallLock = (wallId: Wall['id']) => { commitFloorPlan((current) => ({ ...current, walls: current.walls.map((wall) => wall.id === wallId ? { ...wall, locked: !wall.locked, color: wall.color ?? getWallColor(wall, current.rooms) } : wall) })) }
  const toggleFloorLock = (roomId: Room['id']) => { commitFloorPlan((current) => ({ ...current, rooms: current.rooms.map((room) => room.id === roomId ? { ...room, floorLocked: !room.floorLocked } : room) })) }
  const toggleFurnitureLock = (furnitureId: FurnitureItem['id']) => { commitFloorPlan((current) => classifyPlan({ ...current, rooms: current.rooms.map((room) => ({ ...room, furniture: room.furniture.map((item) => item.id === furnitureId ? { ...item, locked: !item.locked } : item) })) })) }

  return (
    <ProjectContext.Provider value={{
      floorPlan, hasUnsavedChanges, canUndo: past.length > 0, canRedo: future.length > 0, currentProjectId, projects, hasSavedProject,
      updateFloorPlan, commitFloorPlan, recordFloorPlanSnapshot, undoFloorPlan, redoFloorPlan, markSaved,
      lastSavedAt, isSaving, saveError, saveNow, newProject, openProject, deleteProjectById, renameCurrentProject,
      duplicateProjectAsFloorTwo: duplicateProjectToSecondFloor, loadTemplate, addFurniture, updateFurniture, moveFurniture, updateWallHeight,
      updateRoomColors, updateWallColor, updateFloorColor, standardizeWallColors, standardizeFloorColors,
      toggleFurnitureLock, toggleWallLock, toggleFloorLock,
    }}>
      {children}
    </ProjectContext.Provider>
  )
}

export function useProject() {
  const project = useContext(ProjectContext)
  if (!project) throw new Error('useProject must be used inside ProjectProvider')
  return project
}