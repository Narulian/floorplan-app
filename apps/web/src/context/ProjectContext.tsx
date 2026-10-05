import { createContext, useContext, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react'
import { exampleFloorPlan, type FloorPlan, type FurnitureItem, type Wall } from '@floorplan/shared'

interface ProjectContextValue {
  floorPlan: FloorPlan
  setFloorPlan: Dispatch<SetStateAction<FloorPlan>>
  toggleFurnitureLock: (furnitureId: FurnitureItem['id']) => void
  toggleWallLock: (wallId: Wall['id']) => void
}

const ProjectContext = createContext<ProjectContextValue | null>(null)

export function ProjectProvider({ children }: { children: ReactNode }) {
  const [floorPlan, setFloorPlan] = useState(exampleFloorPlan)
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
    <ProjectContext.Provider value={{ floorPlan, setFloorPlan, toggleFurnitureLock, toggleWallLock }}>
      {children}
    </ProjectContext.Provider>
  )
}

export function useProject() {
  const project = useContext(ProjectContext)
  if (!project) throw new Error('useProject must be used inside ProjectProvider')
  return project
}
