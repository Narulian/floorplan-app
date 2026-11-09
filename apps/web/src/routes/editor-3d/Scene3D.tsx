import { useEffect } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { FirstPersonControls, Grid, OrbitControls } from '@react-three/drei'
import { getBounds, type FloorPlan, type FurnitureItem } from '@floorplan/shared'
import Furniture from './Furniture'
import RoomLabel3D from './RoomLabel3D'
import Walls3D from './Walls3D'

function FirstPersonView({ enabled }: { enabled: boolean }) {
  const { camera } = useThree()
  useEffect(() => {
    camera.position.set(2.6, 1.6, 3.4)
    camera.lookAt(0, 1.5, 0)
  }, [camera])
  return <FirstPersonControls enabled={enabled} lookSpeed={0.08} movementSpeed={2} />
}

interface Scene3DProps {
  firstPerson: boolean
  floorPlan: FloorPlan
  wallHeight: number
  furnitureDragging: boolean
  onFurnitureDraggingChange: (dragging: boolean) => void
  onFurnitureMoveStart: () => void
  onMoveFurniture: (itemId: string, position: [number, number, number]) => void
  onSelectFurniture: (item: FurnitureItem) => void
  selectedId: string | null
  showRoomLabels: boolean
  onSelectRoom: (roomId: string) => void
  selectedRoomId: string | null
  onSelectWall: (wallId: string) => void
  selectedWallId: string | null
}

export default function Scene3D({ firstPerson, floorPlan, furnitureDragging, onFurnitureDraggingChange, onFurnitureMoveStart, onMoveFurniture, onSelectFurniture, onSelectRoom, selectedRoomId, onSelectWall, selectedWallId, selectedId, wallHeight, showRoomLabels }: Scene3DProps) {
  const floorBounds = getBounds(floorPlan.rooms.flatMap((room) => room.outline))
  const floorCenterX = floorBounds ? (floorBounds.minX + floorBounds.maxX) / 2 : 0
  const floorCenterY = floorBounds ? (floorBounds.minY + floorBounds.maxY) / 2 : 0

  return (
    <Canvas shadows camera={{ position: [6, 12, 6], fov: 44 }}>
      <color attach="background" args={['#edf4f0']} />
      <ambientLight intensity={1.4} />
      <directionalLight position={[5, 8, 5]} intensity={2} castShadow />
      <Walls3D
        floorPlan={floorPlan}
        height={wallHeight}
        onSelectRoom={onSelectRoom}
        selectedRoomId={selectedRoomId}
        onSelectWall={onSelectWall}
        selectedWallId={selectedWallId}
      />
      {showRoomLabels && floorPlan.rooms.map((room) => {
        const polygon = room.outline
        const centerX = polygon.reduce((sum, point) => sum + point.x, 0) / polygon.length
        const centerZ = polygon.reduce((sum, point) => sum + point.y, 0) / polygon.length
        return <RoomLabel3D key={room.id} room={room} position={[centerX - floorCenterX, 2.1, centerZ - floorCenterY]} />
      })}
      <Furniture rooms={floorPlan.rooms} onDraggingChange={onFurnitureDraggingChange} onMoveStart={onFurnitureMoveStart} onMove={onMoveFurniture} onSelect={onSelectFurniture} selectedId={selectedId} />
      <Grid args={[20, 20]} cellSize={0.5} cellThickness={0.5} sectionSize={2} sectionThickness={1} sectionColor="#abc4c2" cellColor="#dbe6e3" fadeDistance={18} infiniteGrid />
      {firstPerson
        ? <FirstPersonView enabled={!furnitureDragging} />
        : <OrbitControls enablePan enabled={!furnitureDragging} maxPolarAngle={Math.PI / 2.05} minDistance={3} maxDistance={20} />}
    </Canvas>
  )
}
