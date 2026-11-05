import { Billboard, Text } from '@react-three/drei'
import type { Room } from '@floorplan/shared'

interface RoomLabel3DProps {
  room: Room
  position: [number, number, number]
}

export default function RoomLabel3D({ room, position }: RoomLabel3DProps) {
  const label = room.type ?? room.kind ?? room.name

  return (
    <Billboard position={position}>
      <mesh position={[0, 0, -0.01]}>
        <planeGeometry args={[1.3, 0.42]} />
        <meshBasicMaterial color="#123b4a" transparent opacity={0.78} depthWrite={false} />
      </mesh>
      <Text position={[0, 0.075, 0]} fontSize={0.15} color="white" anchorX="center" anchorY="middle" outlineColor="#123b4a" outlineWidth={0.006}>
        {room.name}
      </Text>
      <Text position={[0, -0.105, 0]} fontSize={0.1} color="#dbe6e3" anchorX="center" anchorY="middle" outlineColor="#123b4a" outlineWidth={0.004}>
        {label}
      </Text>
    </Billboard>
  )
}
