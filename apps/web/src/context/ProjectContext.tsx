import { createContext, useContext, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react'
import { exampleFurniture, type FurnitureItem } from '../data/exampleFurniture'
import { exampleRoom, type Point2D } from '../data/exampleRoom'

interface ProjectContextValue {
  furniture: FurnitureItem[]
  roomPoints: Point2D[]
  setFurniture: Dispatch<SetStateAction<FurnitureItem[]>>
  setRoomPoints: Dispatch<SetStateAction<Point2D[]>>
}

const ProjectContext = createContext<ProjectContextValue | null>(null)

export function ProjectProvider({ children }: { children: ReactNode }) {
  const [roomPoints, setRoomPoints] = useState(exampleRoom)
  const [furniture, setFurniture] = useState(exampleFurniture)
  return (
    <ProjectContext.Provider value={{ furniture, roomPoints, setFurniture, setRoomPoints }}>
      {children}
    </ProjectContext.Provider>
  )
}

export function useProject() {
  const project = useContext(ProjectContext)
  if (!project) throw new Error('useProject must be used inside ProjectProvider')
  return project
}
