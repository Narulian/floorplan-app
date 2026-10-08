import { Html } from '@react-three/drei'
import type { Room } from '@floorplan/shared'

interface RoomLabel3DProps {
  room: Room
  position: [number, number, number]
}

export default function RoomLabel3D({ room, position }: RoomLabel3DProps) {
  const label = room.type ?? room.kind ?? room.name

  return (
    <Html position={position} center distanceFactor={12}>
      <div
        style={{
          background: 'rgba(18, 59, 74, 0.75)',
          color: 'white',
          borderRadius: 8,
          padding: '5px 8px',
          fontSize: 12,
          whiteSpace: 'nowrap',
          border: '1px solid rgba(255,255,255,0.2)',
          boxShadow: '0 6px 18px rgba(0,0,0,0.18)',
        }}
      >
        {room.name}
        <div style={{ fontSize: 10, opacity: 0.8 }}>{label}</div>
      </div>
    </Html>
  )
}
