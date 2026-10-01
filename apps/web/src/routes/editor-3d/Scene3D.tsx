import { useEffect } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { FirstPersonControls, Grid, OrbitControls } from '@react-three/drei'
import type { FurnitureItem } from '../../data/exampleFurniture'
import type { Point2D } from '../../data/exampleRoom'
import Furniture from './Furniture'
import Walls3D from './Walls3D'

function FirstPersonView() {
  const { camera } = useThree()
  useEffect(() => {
    camera.position.set(2.6, 1.6, 3.4)
    camera.lookAt(2.6, 1.5, 0)
  }, [camera])
  return <FirstPersonControls lookSpeed={0.08} movementSpeed={2} />
}

interface Scene3DProps {
  firstPerson: boolean
  furniture: FurnitureItem[]
  wallHeight: number
  onSelectFurniture: (item: FurnitureItem) => void
  points: Point2D[]
  selectedId: string | null
}

export default function Scene3D({ firstPerson, furniture, onSelectFurniture, points, selectedId, wallHeight }: Scene3DProps) {
  return (
    <Canvas shadows camera={{ position: [6, 12, 6], fov: 44 }}>
      <color attach="background" args={['#edf4f0']} />
      <ambientLight intensity={1.4} />
      <directionalLight position={[5, 8, 5]} intensity={2} castShadow />
      <Walls3D points={points} height={wallHeight} />
      <Furniture items={furniture} onSelect={onSelectFurniture} selectedId={selectedId} />
      <Grid args={[20, 20]} cellSize={0.5} cellThickness={0.5} sectionSize={2} sectionThickness={1} sectionColor="#abc4c2" cellColor="#dbe6e3" fadeDistance={18} infiniteGrid />
      {firstPerson
        ? <FirstPersonView />
        : <OrbitControls enablePan maxPolarAngle={Math.PI / 2.05} minDistance={3} maxDistance={20} />}
    </Canvas>
  )
}
