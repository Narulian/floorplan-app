import { createContext, useCallback, useContext, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react'
import { exampleFloorPlan, type FloorPlan, type FurnitureItem, type Room, type Wall } from '@floorplan/shared'

interface ProjectContextValue {
  floorPlan: FloorPlan
  setFloorPlan: Dispatch<SetStateAction<FloorPlan>>
  loadSampleProject: () => void
  initializeEmptyRoomForScan: () => void
  addFurniture: (roomId: string, furniture: FurnitureItem) => void
  updateRoomColors: (roomId: Room['id'], colors: Pick<Room, 'wallColor' | 'floorColor'>) => void
  toggleFurnitureLock: (furnitureId: FurnitureItem['id']) => void
  toggleWallLock: (wallId: Wall['id']) => void
}

const ProjectContext = createContext<ProjectContextValue | null>(null)

export function ProjectProvider({ children }: { children: ReactNode }) {
  const [floorPlan, setFloorPlan] = useState(exampleFloorPlan)
  const loadSampleProject = useCallback(() => {
    setFloorPlan(exampleFloorPlan)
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

    setFloorPlan({
      id: 'photo-scan-project',
      name: 'Habitación escaneada',
      level: 1,
      rooms: [{
        id: roomId,
        name: 'Habitación escaneada',
        kind: 'other',
        outline,
        furniture: [],
      }],
      walls: outline.map((start, index) => wall(
        `scan-wall-${index + 1}`,
        start,
        outline[(index + 1) % outline.length],
      )),
    })
  }, [])
  const addFurniture = (roomId: string, furniture: FurnitureItem) => {
    setFloorPlan((current) => ({
      ...current,
      rooms: current.rooms.map((room) => (
        room.id === roomId
          ? { ...room, furniture: [...room.furniture, furniture] }
          : room
      )),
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
    setFloorPlan((current) => ({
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
      addFurniture,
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
