import { createContext, useCallback, useContext, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react'
import { detectRoomType, exampleFloorPlan, getRoomKindFromType, type FloorPlan, type FurnitureItem, type Room, type Wall } from '@floorplan/shared'

interface ProjectContextValue {
  floorPlan: FloorPlan
  setFloorPlan: Dispatch<SetStateAction<FloorPlan>>
  loadSampleProject: () => void
  initializeEmptyRoomForScan: () => void
  initializeBlankCanvas: () => void
  addFurniture: (roomId: string, furniture: FurnitureItem) => void
  moveFurniture: (itemId: string, position: [number, number, number]) => void
  updateRoomColors: (roomId: Room['id'], colors: Pick<Room, 'wallColor' | 'floorColor'>) => void
  toggleFurnitureLock: (furnitureId: FurnitureItem['id']) => void
  toggleWallLock: (wallId: Wall['id']) => void
}

const ProjectContext = createContext<ProjectContextValue | null>(null)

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
  const [floorPlan, setFloorPlan] = useState(() => classifyPlan(exampleFloorPlan))
  const loadSampleProject = useCallback(() => {
    setFloorPlan(classifyPlan(exampleFloorPlan))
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

    setFloorPlan(classifyPlan({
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
    }))
  }, [])
  const initializeBlankCanvas = useCallback(() => {
    setFloorPlan({
      id: `project-${crypto.randomUUID()}`,
      name: 'Proyecto nuevo',
      level: 1,
      rooms: [],
      walls: [],
    })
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
      setFloorPlan,
      loadSampleProject,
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
