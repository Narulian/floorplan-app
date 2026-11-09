import { createContext, useCallback, useContext, useReducer, type Dispatch, type ReactNode, type SetStateAction } from 'react'
import { detectRoomType, exampleFloorPlan, getRoomKindFromType, getWallColor, type FloorPlan, type FurnitureItem, type Room, type Wall } from '@floorplan/shared'

interface ProjectContextValue {
  floorPlan: FloorPlan
  hasUnsavedChanges: boolean
  canUndo: boolean
  canRedo: boolean
  setFloorPlan: Dispatch<SetStateAction<FloorPlan>>
  commitFloorPlan: Dispatch<SetStateAction<FloorPlan>>
  recordFloorPlanSnapshot: (snapshot: FloorPlan) => void
  undoFloorPlan: () => void
  redoFloorPlan: () => void
  loadGenericHome: () => void
  initializeBlankCanvas: () => void
  addFurniture: (roomId: string, furniture: FurnitureItem) => void
  moveFurniture: (itemId: string, position: [number, number, number]) => void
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
}

type ProjectAction =
  | { type: 'update'; update: SetStateAction<FloorPlan> }
  | { type: 'commit'; update: SetStateAction<FloorPlan> }
  | { type: 'record'; snapshot: FloorPlan }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'load'; floorPlan: FloorPlan }

function projectReducer(state: ProjectState, action: ProjectAction): ProjectState {
  if (action.type === 'load') {
    return { floorPlan: action.floorPlan, hasUnsavedChanges: false, past: [], future: [] }
  }

  if (action.type === 'record') {
    return {
      ...state,
      past: [...state.past, action.snapshot].slice(-100),
      future: [],
    }
  }

  if (action.type === 'undo') {
    const previous = state.past[state.past.length - 1]
    if (!previous) return state
    return {
      floorPlan: previous,
      hasUnsavedChanges: true,
      past: state.past.slice(0, -1),
      future: [...state.future, state.floorPlan],
    }
  }

  if (action.type === 'redo') {
    const next = state.future[state.future.length - 1]
    if (!next) return state
    return {
      floorPlan: next,
      hasUnsavedChanges: true,
      past: [...state.past, state.floorPlan].slice(-100),
      future: state.future.slice(0, -1),
    }
  }

  const floorPlan = typeof action.update === 'function'
    ? action.update(state.floorPlan)
    : action.update
  return floorPlan === state.floorPlan
    ? state
    : {
        floorPlan,
        hasUnsavedChanges: true,
        past: action.type === 'commit' ? [...state.past, state.floorPlan].slice(-100) : state.past,
        future: [],
      }
}

function createEmptyFloorPlan(): FloorPlan {
  return {
    id: `project-${crypto.randomUUID()}`,
    name: 'Proyecto nuevo',
    level: 1,
    rooms: [],
    walls: [],
  }
}

function classifyRoom(room: Room): Room {
  const type = detectRoomType(room.furniture)
  return {
    ...room,
    type,
    kind: getRoomKindFromType(type),
  }
}

function classifyPlan(floorPlan: FloorPlan): FloorPlan {
  return {
    ...floorPlan,
    rooms: floorPlan.rooms.map(classifyRoom),
  }
}

export function ProjectProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(projectReducer, {
    floorPlan: createEmptyFloorPlan(),
    hasUnsavedChanges: false,
    past: [],
    future: [],
  })
  const { floorPlan, hasUnsavedChanges, past, future } = state
  const setFloorPlan = useCallback<Dispatch<SetStateAction<FloorPlan>>>((update) => {
    dispatch({ type: 'update', update })
  }, [])
  const commitFloorPlan = useCallback<Dispatch<SetStateAction<FloorPlan>>>((update) => {
    dispatch({ type: 'commit', update })
  }, [])
  const recordFloorPlanSnapshot = useCallback((snapshot: FloorPlan) => {
    dispatch({ type: 'record', snapshot })
  }, [])
  const undoFloorPlan = useCallback(() => dispatch({ type: 'undo' }), [])
  const redoFloorPlan = useCallback(() => dispatch({ type: 'redo' }), [])
  const loadGenericHome = useCallback(() => {
    dispatch({ type: 'load', floorPlan: classifyPlan(exampleFloorPlan) })
  }, [])
  const initializeBlankCanvas = useCallback(() => {
    dispatch({ type: 'load', floorPlan: createEmptyFloorPlan() })
  }, [])
  const addFurniture = (roomId: string, furniture: FurnitureItem) => {
    setFloorPlan((current) => classifyPlan({
      ...current,
      rooms: current.rooms.map((room) => (
        room.id === roomId
          ? { ...room, furniture: [...room.furniture, furniture] }
          : room
      )),
    }))
  }
  const moveFurniture = (itemId: string, position: [number, number, number]) => {
    setFloorPlan((current) => classifyPlan({
      ...current,
      rooms: current.rooms.map((room) => ({
        ...room,
        furniture: room.furniture.map((item) => item.id === itemId ? { ...item, position } : item),
      })),
    }))
  }
  const updateRoomColors = (roomId: Room['id'], colors: Partial<Pick<Room, 'wallColor' | 'floorColor'>>) => {
    commitFloorPlan((current) => {
      const targetRoom = current.rooms.find((room) => room.id === roomId)
      if (!targetRoom) return current

      return {
        ...current,
        rooms: current.rooms.map((room) => room.id === roomId
          ? {
              ...room,
              ...colors,
              ...(room.floorLocked ? { floorColor: room.floorColor } : {}),
            }
          : room),
        walls: colors.wallColor === undefined
          ? current.walls
          : current.walls.map((wall) => {
              if (!wall.roomIds.includes(roomId)) return wall
              if (wall.locked) return { ...wall, color: wall.color ?? getWallColor(wall, current.rooms) }
              return { ...wall, color: colors.wallColor }
            }),
      }
    })
  }
  const updateWallColor = (wallId: Wall['id'], color: string) => {
    commitFloorPlan((current) => {
      const wall = current.walls.find((item) => item.id === wallId)
      if (!wall || wall.locked) return current
      return { ...current, walls: current.walls.map((item) => item.id === wallId ? { ...item, color } : item) }
    })
  }
  const updateFloorColor = (roomId: Room['id'], color: string) => {
    commitFloorPlan((current) => {
      const room = current.rooms.find((item) => item.id === roomId)
      if (!room || room.floorLocked) return current
      return { ...current, rooms: current.rooms.map((item) => item.id === roomId ? { ...item, floorColor: color } : item) }
    })
  }
  const standardizeWallColors = (color: string) => {
    commitFloorPlan((current) => ({
      ...current,
      walls: current.walls.map((wall) => wall.locked ? wall : { ...wall, color }),
    }))
  }
  const standardizeFloorColors = (color: string) => {
    commitFloorPlan((current) => ({
      ...current,
      rooms: current.rooms.map((room) => room.floorLocked ? room : { ...room, floorColor: color }),
    }))
  }
  const toggleWallLock = (wallId: Wall['id']) => {
    commitFloorPlan((current) => ({
      ...current,
      walls: current.walls.map((wall) => wall.id === wallId
        ? { ...wall, locked: !wall.locked, color: wall.color ?? getWallColor(wall, current.rooms) }
        : wall),
    }))
  }
  const toggleFloorLock = (roomId: Room['id']) => {
    commitFloorPlan((current) => ({
      ...current,
      rooms: current.rooms.map((room) => room.id === roomId ? { ...room, floorLocked: !room.floorLocked } : room),
    }))
  }
  const toggleFurnitureLock = (furnitureId: FurnitureItem['id']) => {
    commitFloorPlan((current) => classifyPlan({
      ...current,
      rooms: current.rooms.map((room) => ({
        ...room,
        furniture: room.furniture.map((item) => item.id === furnitureId ? { ...item, locked: !item.locked } : item),
      })),
    }))
  }
  return (
    <ProjectContext.Provider value={{
      floorPlan,
      hasUnsavedChanges,
      canUndo: past.length > 0,
      canRedo: future.length > 0,
      setFloorPlan,
      commitFloorPlan,
      recordFloorPlanSnapshot,
      undoFloorPlan,
      redoFloorPlan,
      loadGenericHome,
      initializeBlankCanvas,
      addFurniture,
      moveFurniture,
      updateRoomColors,
      updateWallColor,
      updateFloorColor,
      standardizeWallColors,
      standardizeFloorColors,
      toggleFurnitureLock,
      toggleWallLock,
      toggleFloorLock,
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
