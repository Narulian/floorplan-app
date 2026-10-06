import { useMemo } from 'react'
import { DoubleSide, Shape } from 'three'
import { getBounds, type FloorPlan } from '@floorplan/shared'
import { ALTURA_MINIMA_RECINTO_HABITABLE } from '../../../../../packages/shared/src/normativa'
import LockMarker3D from './LockMarker3D'

interface Walls3DProps {
  floorPlan: FloorPlan
  height?: number
}

export default function Walls3D({ floorPlan, height = ALTURA_MINIMA_RECINTO_HABITABLE }: Walls3DProps) {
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
          <mesh key={`floor-${room.id}`} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]} receiveShadow>
            <shapeGeometry args={[shape]} />
            <meshStandardMaterial color={room.floorColor ?? '#e7eee9'} side={DoubleSide} />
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
          >
            <boxGeometry args={[length, height, wall.thicknessMeters]} />
            <meshStandardMaterial color={
              wall.roomIds
                .map((roomId) => floorPlan.rooms.find((room) => room.id === roomId)?.wallColor)
                .find((color) => color !== undefined)
                ?? (wall.roomIds.length === 2 ? '#315f5a' : '#123b4a')
            } />
            {wall.locked && <group position={[0, height / 2 + 0.12, 0]}><LockMarker3D /></group>}
          </mesh>
        )
      })}
    </group>
  )
}
