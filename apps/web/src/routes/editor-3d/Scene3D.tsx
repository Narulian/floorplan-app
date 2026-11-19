import { useCallback, useRef, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { Grid, OrbitControls } from '@react-three/drei'
import { getBounds, type FloorPlan, type FurnitureItem, type Point2D, type SpawnPoint } from '@floorplan/shared'
import TouchControls from '../../components/TouchControls'
import Furniture from './Furniture'
import FirstPersonView from './FirstPersonView'
import RoomLabel3D from './RoomLabel3D'
import Walls3D from './Walls3D'

interface Scene3DProps {
  firstPerson: boolean
  spawnPoint: SpawnPoint | null
  firstPersonResetKey: number
  interactionEnabled: boolean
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
  onTouchModeChange: (touchMode: boolean) => void
}

export default function Scene3D({ firstPerson, spawnPoint, firstPersonResetKey, interactionEnabled, floorPlan, furnitureDragging, onFurnitureDraggingChange, onFurnitureMoveStart, onMoveFurniture, onSelectFurniture, onSelectRoom, selectedRoomId, onSelectWall, selectedWallId, selectedId, wallHeight, showRoomLabels, onTouchModeChange }: Scene3DProps) {
  const orbitalTarget = useRef<[number, number, number]>([0, 0, 0])
  const joystickMovement = useRef<Point2D>({ x: 0, y: 0 })
  const touchLook = useRef<(deltaX: number, deltaY: number) => void>(() => undefined)
  const [touchMode, setTouchMode] = useState(() => (
    typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches
  ))
  const handleTouchModeChange = useCallback((enabled: boolean) => {
    setTouchMode(enabled)
    onTouchModeChange(enabled)
  }, [onTouchModeChange])
  const roomPoints = floorPlan.rooms.flatMap((room) => room.outline)
  const floorPoints = roomPoints.length > 0
    ? roomPoints
    : floorPlan.walls.flatMap((wall) => [wall.start, wall.end])
  const floorBounds = getBounds(floorPoints)
  const floorCenterX = floorBounds ? (floorBounds.minX + floorBounds.maxX) / 2 : 0
  const floorCenterY = floorBounds ? (floorBounds.minY + floorBounds.maxY) / 2 : 0

  return (
    <>
    <Canvas shadows={!touchMode} dpr={touchMode ? [1, 1.5] : undefined} gl={touchMode ? { antialias: false, powerPreference: 'low-power' } : undefined} camera={{ position: [6, 12, 6], fov: 44 }}>
      <color attach="background" args={['#edf4f0']} />
      <ambientLight intensity={1.4} />
      <directionalLight position={[5, 8, 5]} intensity={2} castShadow />
      <Walls3D
        floorPlan={floorPlan}
        height={wallHeight}
        interactionEnabled={interactionEnabled && !firstPerson}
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
      <Furniture interactionEnabled={interactionEnabled && !firstPerson} rooms={floorPlan.rooms} onDraggingChange={onFurnitureDraggingChange} onMoveStart={onFurnitureMoveStart} onMove={onMoveFurniture} onSelect={onSelectFurniture} selectedId={selectedId} />
      <Grid args={[20, 20]} cellSize={0.5} cellThickness={0.5} sectionSize={2} sectionThickness={1} sectionColor="#abc4c2" cellColor="#dbe6e3" fadeDistance={18} infiniteGrid />
      {firstPerson
        ? <FirstPersonView enabled spawnPoint={spawnPoint} centerX={floorCenterX} centerZ={floorCenterY} resetKey={firstPersonResetKey} walls={floorPlan.walls} touchMode={touchMode} joystickMovement={joystickMovement} touchLook={touchLook} />
        : <OrbitControls enablePan enabled={!furnitureDragging} target={orbitalTarget.current} onChange={(event) => {
            if (!event) return
            const { target } = event.target
            orbitalTarget.current = [target.x, target.y, target.z]
          }} maxPolarAngle={Math.PI / 2.05} minDistance={3} maxDistance={20} />}
    </Canvas>
    <TouchControls
      enabled={firstPerson}
      showHint={interactionEnabled}
      onMovementChange={(movement) => {
        joystickMovement.current = movement
      }}
      onLook={(deltaX, deltaY) => touchLook.current(deltaX, deltaY)}
      onTouchModeChange={handleTouchModeChange}
    />
    </>
  )
}
