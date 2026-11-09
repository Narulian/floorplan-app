import type { FurnitureItem, Room } from '@floorplan/shared'
import Button from './Button'
import ColorField from './ColorField'

interface RoomDetailPanelProps {
  room: Room | null
  surface: number
  furniture: FurnitureItem[]
  onRecognizeFromPhoto: () => void
  onFloorColorChange: (color: string) => void
  onToggleFloorLock: () => void
}

export default function RoomDetailPanel({
  room,
  surface,
  furniture,
  onRecognizeFromPhoto,
  onFloorColorChange,
  onToggleFloorLock,
}: RoomDetailPanelProps) {
  if (!room) return null

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div className="measurement-row"><span>Habitación</span><strong>{room.name}</strong></div>
      <div className="measurement-row"><span>Tipo</span><strong>{room.type ?? room.kind}</strong></div>
      <div className="measurement-row"><span>Superficie</span><strong>{surface.toFixed(2)} m²</strong></div>
      <div className="measurement-row"><span>Muebles</span><strong>{furniture.length} elementos</strong></div>
      <ColorField
        id={`floor-color-${room.id}`}
        label="Color de piso"
        value={room.floorColor ?? '#e7eee9'}
        disabled={room.floorLocked}
        onChange={onFloorColorChange}
      />
      <Button variant="secondary" className="color-lock-button" onClick={onToggleFloorLock}>
        {room.floorLocked ? 'Desbloquear piso' : 'Bloquear piso'}
      </Button>
      {room.floorLocked && <div className="detail-tip">Color del piso protegido. Pulsa E o desbloquea para editarlo.</div>}
      <Button variant="secondary" className="full-button" onClick={onRecognizeFromPhoto}>Reconocer desde foto</Button>
      {furniture.length > 0 && (
        <div className="panel-section">
          <div className="section-heading">Listado</div>
          {furniture.map((item) => (
            <div key={item.id} className="measurement-row">
              <span>{item.name}</span>
              <strong>{item.category}</strong>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
