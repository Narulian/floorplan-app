import { createContext, useCallback, useContext, useReducer, type Dispatch, type ReactNode, type SetStateAction } from 'react'
import { detectRoomType, exampleFloorPlan, getRoomKindFromType, type FloorPlan, type FurnitureItem, type Room, type Wall } from '@floorplan/shared'

interface ProjectContextValue {
  floorPlan: FloorPlan
  hasUnsavedChanges: boolean
  setFloorPlan: Dispatch<SetStateAction<FloorPlan>>
  loadGenericHome: () => void
  initializeEmptyRoomForScan: () => void
  initializeBlankCanvas: () => void
  addFurniture: (roomId: string, furniture: FurnitureItem) => void
  moveFurniture: (itemId: string, position: [number, number, number]) => void
  updateRoomColors: (roomId: Room['id'], colors: Pick<Room, 'wallColor' | 'floorColor'>) => void
  toggleFurnitureLock: (furnitureId: FurnitureItem['id']) => void
  toggleWallLock: (wallId: Wall['id']) => void
}

const ProjectContext = createContext<ProjectContextValue | null>(null)

interface ProjectState {
  floorPlan: FloorPlan
  hasUnsavedChanges: boolean
}

type ProjectAction =
  | { type: 'update'; update: SetStateAction<FloorPlan> }
  | { type: 'load'; floorPlan: FloorPlan }

function projectReducer(state: ProjectState, action: ProjectAction): ProjectState {
  if (action.type === 'load') {
    return { floorPlan: action.floorPlan, hasUnsavedChanges: false }
  }

  const floorPlan = typeof action.update === 'function'
    ? action.update(state.floorPlan)
    : action.update
  return floorPlan === state.floorPlan
    ? state
    : { floorPlan, hasUnsavedChanges: true }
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
  const [{ floorPlan, hasUnsavedChanges }, dispatch] = useReducer(projectReducer, {
    floorPlan: createEmptyFloorPlan(),
    hasUnsavedChanges: false,
  })
  const setFloorPlan = useCallback<Dispatch<SetStateAction<FloorPlan>>>((update) => {
    dispatch({ type: 'update', update })
  }, [])
  const loadGenericHome = useCallback(() => {
    dispatch({ type: 'load', floorPlan: classifyPlan(exampleFloorPlan) })
  }, [])
  const initializeEmptyRoomForScan = useCallback(() => {
    const roomId = 'room-scan-01'
    const outline = [
      { x: 0, y: 0 },
      { x: 5, y: 0 },
      { x: 5, y: 5 },
      { x: 0, y: 5 },
    ]
    const wall = (id: string, start: typeof outline[number], end: typeof outline[number]): Wall => ({
      id,
      start,
      end,
      thicknessMeters: 0.14,
      heightMeters: 2.3,
      roomIds: [roomId],
      locked: false,
    })

    dispatch({ type: 'load', floorPlan: classifyPlan({
      id: 'photo-scan-project',
      name: 'Habitación escaneada',
      level: 1,
      rooms: [{
        id: roomId,
        name: 'Habitación escaneada',
        kind: 'other',
        type: 'Habitación',
        outline,
        furniture: [],
      }],
      walls: outline.map((start, index) => wall(
        `scan-wall-${index + 1}`,
        start,
        outline[(index + 1) % outline.length],
      )),
    }) })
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
  const updateRoomColors = (roomId: Room['id'], colors: Pick<Room, 'wallColor' | 'floorColor'>) => {
    setFloorPlan((current) => ({
      ...current,
      rooms: current.rooms.map((room) => (
        room.id === roomId
          ? { ...room, ...colors }
          : room
      )),
    }))
  }
  const toggleWallLock = (wallId: Wall['id']) => {
    setFloorPlan((current) => ({
      ...current,
      walls: current.walls.map((wall) => wall.id === wallId ? { ...wall, locked: !wall.locked } : wall),
    }))
  }
  const toggleFurnitureLock = (furnitureId: FurnitureItem['id']) => {
    setFloorPlan((current) => classifyPlan({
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
      setFloorPlan,
      loadGenericHome,
      initializeEmptyRoomForScan,
      initializeBlankCanvas,
      addFurniture,
      moveFurniture,
      updateRoomColors,
      toggleFurnitureLock,
      toggleWallLock,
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
