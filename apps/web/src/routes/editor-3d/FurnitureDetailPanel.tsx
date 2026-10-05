import type { ChangeEvent } from 'react'
import type { FurnitureItem } from '@floorplan/shared'

interface FurnitureDetailPanelProps {
  item: FurnitureItem | null
  onChange: (next: FurnitureItem) => void
}

export default function FurnitureDetailPanel({ item, onChange }: FurnitureDetailPanelProps) {
  if (!item) {
    return <aside className="detail-sidebar"><div className="eyebrow">DETALLES</div><h2>Tu espacio</h2><p className="detail-empty">Selecciona un mueble en la escena para editar su color, agregar una nota o adjuntar una foto.</p><div className="detail-tip">Consejo: arrastra para orbitar y usa la rueda para acercarte.</div></aside>
  }

  const updatePhoto = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0]
    if (file) onChange({ ...item, photo: URL.createObjectURL(file) })
  }

  return (
    <aside className="detail-sidebar">
      <div className="eyebrow">{item.category.toUpperCase()}</div><h2>{item.name}</h2>
      <div className="detail-tip">{item.locked ? '🔒 Mueble bloqueado: no se puede mover. Pulsa E para desbloquearlo.' : 'Pulsa E para bloquear este mueble y evitar movimientos.'}</div>
      <label className="field-label" htmlFor="furniture-color">Color</label>
      <div className="color-field"><input id="furniture-color" type="color" value={item.color} onChange={(event) => onChange({ ...item, color: event.target.value })} /><span>{item.color.toUpperCase()}</span></div>
      <label className="field-label" htmlFor="furniture-note">Nota</label>
      <textarea id="furniture-note" rows={4} value={item.note} onChange={(event) => onChange({ ...item, note: event.target.value })} placeholder="Agrega una nota para este mueble" />
      <label className="field-label" htmlFor="furniture-photo">Foto de referencia</label>
      <label className="photo-upload" htmlFor="furniture-photo">
        {item.photo ? <img src={item.photo} alt={`Referencia de ${item.name}`} /> : <><span>＋</span><small>Subir una imagen</small></>}
      </label>
      <input className="visually-hidden" id="furniture-photo" type="file" accept="image/*" onChange={updatePhoto} />
      <div className="furniture-size">Tamaño · {item.size[0].toFixed(2)} × {item.size[2].toFixed(2)} m</div>
    </aside>
  )
}
