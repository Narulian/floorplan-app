import type { FurnitureItem, Room } from '@floorplan/shared'

interface RoomDetailPanelProps {
  room: Room | null
  surface: number
  furniture: FurnitureItem[]
}

export default function RoomDetailPanel({ room, surface, furniture }: RoomDetailPanelProps) {
  if (!room) return null

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div className="measurement-row"><span>Habitación</span><strong>{room.name}</strong></div>
      <div className="measurement-row"><span>Tipo</span><strong>{room.type ?? room.kind}</strong></div>
      <div className="measurement-row"><span>Superficie</span><strong>{surface.toFixed(2)} m²</strong></div>
      <div className="measurement-row"><span>Muebles</span><strong>{furniture.length} elementos</strong></div>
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
