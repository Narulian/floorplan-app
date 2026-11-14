import { useMemo } from 'react'
import { DoubleSide, Shape } from 'three'
import { getBounds, getWallColor, type FloorPlan } from '@floorplan/shared'
import { ALTURA_MINIMA_RECINTO_HABITABLE } from '../../../../../packages/shared/src/normativa'
import { FLOOR_SURFACE_Y } from './sceneConstants'

interface Walls3DProps {
  floorPlan: FloorPlan
  height?: number
  interactionEnabled: boolean
  onSelectRoom: (roomId: string) => void
  selectedRoomId: string | null
  onSelectWall: (wallId: string) => void
  selectedWallId: string | null
}

export default function Walls3D({ floorPlan, height = ALTURA_MINIMA_RECINTO_HABITABLE, interactionEnabled, onSelectRoom, selectedRoomId, onSelectWall, selectedWallId }: Walls3DProps) {
  const bounds = useMemo(
    () => getBounds(floorPlan.rooms.flatMap((room) => room.outline)),
    [floorPlan.rooms],
  )
  if (!bounds) return null

  const centerX = (bounds.minX + bounds.maxX) / 2
  const centerY = (bounds.minY + bounds.maxY) / 2

  return (
    <group>
      {floorPlan.rooms.map((room) => {
        const shape = new Shape()
        room.outline.forEach((point, index) => {
          const x = point.x - centerX
          const y = centerY - point.y
          if (index === 0) shape.moveTo(x, y)
          else shape.lineTo(x, y)
        })
        shape.closePath()
        return (
          <mesh
            key={`floor-${room.id}`}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, FLOOR_SURFACE_Y, 0]}
            receiveShadow
            onClick={(event) => {
              if (!interactionEnabled) return
              event.stopPropagation()
              onSelectRoom(room.id)
            }}
            onPointerDown={(event) => event.stopPropagation()}
          >
            <shapeGeometry args={[shape]} />
            <meshStandardMaterial color={room.floorColor ?? '#e7eee9'} side={DoubleSide} emissive={selectedRoomId === room.id ? '#e17d52' : '#000000'} emissiveIntensity={0.12} />
          </mesh>
        )
      })}
      {floorPlan.walls.map((wall) => {
        const dx = wall.end.x - wall.start.x
        const dy = wall.end.y - wall.start.y
        const length = Math.hypot(dx, dy)
        const angle = Math.atan2(dy, dx)
        return (
          <mesh
            key={wall.id}
            position={[(wall.start.x + wall.end.x) / 2 - centerX, height / 2, (wall.start.y + wall.end.y) / 2 - centerY]}
            rotation={[0, -angle, 0]}
            castShadow
            receiveShadow
            onClick={(event) => {
              if (!interactionEnabled) return
              event.stopPropagation()
              onSelectWall(wall.id)
            }}
            onPointerDown={(event) => event.stopPropagation()}
          >
            <boxGeometry args={[length, height, wall.thicknessMeters]} />
            <meshStandardMaterial
              color={getWallColor(wall, floorPlan.rooms)}
              emissive={selectedWallId === wall.id ? '#e17d52' : '#000000'}
              emissiveIntensity={selectedWallId === wall.id ? 0.12 : 0}
            />
          </mesh>
        )
      })}
    </group>
  )
}
