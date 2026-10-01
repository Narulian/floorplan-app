import type { Point2D } from '../../data/exampleRoom'
import { ALTURA_MINIMA_RECINTO_HABITABLE } from '../../../../../packages/shared/src/normativa'

interface Walls3DProps {
  points: Point2D[]
  height?: number
}

export default function Walls3D({ points, height = ALTURA_MINIMA_RECINTO_HABITABLE }: Walls3DProps) {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]} receiveShadow>
        <planeGeometry args={[5.2, 3.8]} />
        <meshStandardMaterial color="#e7eee9" />
      </mesh>
      {points.map((point, index) => {
        const next = points[(index + 1) % points.length]
        const dx = next.x - point.x
        const dy = next.y - point.y
        const length = Math.hypot(dx, dy)
        const angle = Math.atan2(dy, dx)
        return (
          <mesh
            key={index}
            position={[(point.x + next.x) / 2 - 2.6, height / 2, (point.y + next.y) / 2 - 1.9]}
            rotation={[0, -angle, 0]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[length, height, 0.14]} />
            <meshStandardMaterial color="#123b4a" />
          </mesh>
        )
      })}
    </group>
  )
}
