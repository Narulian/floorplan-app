import type { Room, Wall } from '@floorplan/shared'
import Button from './Button'
import ColorField from './ColorField'

interface WallDetailPanelProps {
  wall: Wall
  rooms: Room[]
  color: string
  onColorChange: (color: string) => void
  onToggleLock: () => void
}

export default function WallDetailPanel({ wall, rooms, color, onColorChange, onToggleLock }: WallDetailPanelProps) {
  const length = Math.hypot(wall.end.x - wall.start.x, wall.end.y - wall.start.y)
  const roomNames = wall.roomIds
    .map((roomId) => rooms.find((room) => room.id === roomId)?.name ?? roomId)
    .join(' / ')

  return (
    <div className="wall-detail-panel">
      <div className="measurement-row"><span>Longitud</span><strong>{length.toFixed(2)} m</strong></div>
      <div className="measurement-row"><span>Habitaciones</span><strong>{roomNames || '—'}</strong></div>
      <ColorField
        id={`wall-color-${wall.id}`}
        label="Color de pared"
        value={color}
        disabled={wall.locked}
        onChange={onColorChange}
      />
      <Button variant="secondary" className="color-lock-button" onClick={onToggleLock}>
        {wall.locked ? 'Desbloquear pared' : 'Bloquear pared'}
      </Button>
      {wall.locked && <div className="detail-tip">Color protegido. Pulsa E o desbloquea para editarlo.</div>}
    </div>
  )
}