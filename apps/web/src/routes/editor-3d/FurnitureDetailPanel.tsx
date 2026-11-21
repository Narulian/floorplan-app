import { useMemo, useState, type ChangeEvent } from 'react'
import { getBounds, type FurnitureItem, type FurniturePhotoUpdate } from '@floorplan/shared'
import Button from '../../components/Button'
import ColorField from '../../components/ColorField'
import { useProject } from '../../context/ProjectContext'
import { FurnitureFromPhotoModal } from '../../features/photo-detection/FurnitureFromPhotoModal'

interface FurnitureDetailPanelProps {
  item: FurnitureItem | null
  onChange: (next: FurnitureItem) => void
  onApplyFurniture: (roomId: string, updates: FurniturePhotoUpdate[]) => void
  onDelete: (itemId: string) => void
  onCollapse: () => void
}

export default function FurnitureDetailPanel({ item, onChange, onApplyFurniture, onDelete, onCollapse }: FurnitureDetailPanelProps) {
  const { floorPlan } = useProject()
  const [showPhotoModal, setShowPhotoModal] = useState(false)
  const targetRoom = useMemo(() => (
    item ? floorPlan.rooms.find((room) => room.furniture.some((entry) => entry.id === item.id)) ?? null : null
  ), [floorPlan.rooms, item])
  const roomBounds = targetRoom ? getBounds(targetRoom.outline) : null

  if (!item) {
    return <aside className="detail-sidebar"><button className="panel-collapse" type="button" aria-label="Contraer panel de detalles" onClick={onCollapse}>›</button><div className="eyebrow">DETALLES</div><h2>Tu espacio</h2><p className="detail-empty">Selecciona un mueble en la escena para editar su color, agregar una nota o adjuntar una foto.</p><div className="detail-tip">Consejo: arrastra para orbitar y usa la rueda para acercarte.</div></aside>
  }

  const updatePhoto = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0]
    if (file) onChange({ ...item, photo: URL.createObjectURL(file) })
  }

  const canAddFromPhoto = Boolean(targetRoom && roomBounds)

  return (
    <>
      <aside className="detail-sidebar">
        <button className="panel-collapse" type="button" aria-label="Contraer panel de detalles" onClick={onCollapse}>›</button>
        <div className="eyebrow">{item.category.toUpperCase()}</div><h2>{item.name}</h2>
        <div className="detail-tip">{item.locked ? '🔒 Mueble bloqueado: no se puede mover. Pulsa E para desbloquearlo.' : 'Pulsa E para bloquear este mueble y evitar movimientos.'}</div>
        <ColorField id="furniture-color" label="Color" value={item.color} onChange={(color) => onChange({ ...item, color })} />
        <label className="field-label" htmlFor="furniture-note">Nota</label>
        <textarea id="furniture-note" rows={4} value={item.note} onChange={(event) => onChange({ ...item, note: event.target.value })} placeholder="Agrega una nota para este mueble" />
        <label className="field-label" htmlFor="furniture-photo">Foto de referencia</label>
        <label className="photo-upload" htmlFor="furniture-photo">
          {item.photo ? <img src={item.photo} alt={`Referencia de ${item.name}`} /> : <><span>＋</span><small>Subir una imagen</small></>}
        </label>
        <input className="visually-hidden" id="furniture-photo" type="file" accept="image/*" onChange={updatePhoto} />
        <div className="furniture-size">Tamaño · {item.size[0].toFixed(2)} × {item.size[2].toFixed(2)} m</div>
        <div className="detail-actions photo-recognition-section">
          <Button variant="secondary" className="full-button" onClick={() => setShowPhotoModal(true)} disabled={!canAddFromPhoto}>
            Reconocer muebles desde foto
          </Button>
          <p>Detecta muebles en una foto y los agrega a esta habitación</p>
        </div>
        <div className="detail-actions">
          {item.locked && <div className="detail-tip">Desbloquea el mueble con <kbd>E</kbd> antes de eliminarlo.</div>}
          <Button className="button-primary full-button" onClick={() => onDelete(item.id)} disabled={item.locked}>
            Eliminar mueble
          </Button>
        </div>
      </aside>
      {showPhotoModal && targetRoom && roomBounds && (
        <FurnitureFromPhotoModal roomId={targetRoom.id} roomBounds={roomBounds} onApplyFurniture={onApplyFurniture} onClose={() => setShowPhotoModal(false)} />
      )}
    </>
  )
}
