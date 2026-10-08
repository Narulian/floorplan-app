import { useCallback, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ALTURA_MINIMA_RECINTO_HABITABLE } from '../../../../../packages/shared/src/normativa'
import type { FurnitureItem } from '@floorplan/shared'
import Button from '../../components/Button'
import InstructionsPanel from '../../components/InstructionsPanel'
import { useProject } from '../../context/ProjectContext'
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts'
import FurnitureDetailPanel from './FurnitureDetailPanel'
import Scene3D from './Scene3D'

export default function Editor3DScreen() {
  const { floorPlan, setFloorPlan, toggleFurnitureLock } = useProject()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [firstPerson, setFirstPerson] = useState(false)
  const [showRoomLabels, setShowRoomLabels] = useState(true)
  const [furnitureDragging, setFurnitureDragging] = useState(false)
  const [wallHeightInput, setWallHeightInput] = useState(String(ALTURA_MINIMA_RECINTO_HABITABLE))
  const [saved, setSaved] = useState(true)
  const furniture = useMemo(() => floorPlan.rooms.flatMap((room) => room.furniture), [floorPlan.rooms])
  const furnitureCount = furniture.length
  const wallHeight = Number(wallHeightInput)
  const hasDefinedWallHeight = wallHeightInput.trim() !== '' && Number.isFinite(wallHeight) && wallHeight > 0
  const effectiveWallHeight = hasDefinedWallHeight ? wallHeight : ALTURA_MINIMA_RECINTO_HABITABLE
  const wallHeightWarning = hasDefinedWallHeight && wallHeight < ALTURA_MINIMA_RECINTO_HABITABLE
  const selected = furniture.find((item) => item.id === selectedId) ?? null
  const save = useCallback(() => setSaved(true), [])
  const handleFurnitureDraggingChange = useCallback((dragging: boolean) => setFurnitureDragging(dragging), [])
  useKeyboardShortcuts({
    mode: 'select',
    onCancel: () => setSelectedId(null),
    onSave: save,
    onToggleLock: () => {
      if (!selected) return
      toggleFurnitureLock(selected.id)
      setSaved(false)
    },
  })

  const updateFurniture = useCallback((updated: FurnitureItem) => {
    setFloorPlan((current) => ({
      ...current,
      rooms: current.rooms.map((room) => ({
        ...room,
        furniture: room.furniture.map((item) => item.id === updated.id ? updated : item),
      })),
    }))
    setSaved(false)
  }, [setFloorPlan])

  const moveFurniture = useCallback((itemId: string, position: [number, number, number]) => {
    setFloorPlan((current) => ({
      ...current,
      rooms: current.rooms.map((room) => ({
        ...room,
        furniture: room.furniture.map((item) => item.id === itemId && !item.locked ? { ...item, position } : item),
      })),
    }))
    setSaved(false)
  }, [setFloorPlan])

  return (
    <main className="editor-shell">
      <header className="topbar">
        <Link to="/" className="brand"><span className="brand-mark">F</span><span>floorplan <b>studio</b></span></Link>
        <div className="project-name">{floorPlan.name} <span>·</span> piso {floorPlan.level}</div>
        <div className="top-actions"><Button variant="secondary" onClick={save}>{saved ? 'Guardado' : 'Guardar'}</Button><div className="avatar">N</div></div>
      </header>
      <section className="workspace">
        <aside className="sidebar">
          <div className="eyebrow">PROYECTO</div><h1>{floorPlan.name}</h1>
          <div className="mode-switch"><Link to="/editor-2d">2D</Link><Link className="active" to="/editor-3d">3D</Link></div>
          <div className="panel-section">
            <div className="section-heading">Capas</div>
            <button className="layer"><span className="layer-dot walls" />Muros <small>{floorPlan.walls.length}</small></button>
            <button className="layer selected"><span className="layer-dot furniture" />Mobiliario <small>{furnitureCount}</small></button>
            <button className="layer"><span className="layer-dot openings" />Aberturas <small>0</small></button>
          </div>
          <div className="panel-section tools"><div className="section-heading">Cámara</div><Button className={`tool ${!firstPerson ? 'active' : ''}`} onClick={() => setFirstPerson(false)}>◎ Orbital</Button><Button className={`tool ${firstPerson ? 'active' : ''}`} onClick={() => setFirstPerson(true)}>⌖ Primera persona</Button></div>
          <div className="panel-section tools">
            <div className="section-heading">Etiquetas</div>
            <Button className={`tool ${showRoomLabels ? 'active' : ''}`} onClick={() => setShowRoomLabels((current) => !current)}>
              {showRoomLabels ? 'Ocultar etiquetas' : 'Mostrar etiquetas'}
            </Button>
          </div>
          <div className="sidebar-footer"><span className="status-dot" />{saved ? 'Todos los cambios guardados' : 'Cambios sin guardar'}</div>
        </aside>
        <section className="canvas-area">
          <div className="canvas-toolbar">
            <div className="toolbar-title">PISO {floorPlan.level} · VISTA 3D</div>
            <div className="canvas-toolbar-controls">
              <label className="wall-height-control">Altura de muros<input aria-label="Altura de muros en metros" type="number" min="0.1" step="0.1" value={wallHeightInput} onChange={(event) => setWallHeightInput(event.currentTarget.value)} /><span>m</span></label>
              {wallHeightWarning && <div className="wall-height-warning" role="status"><span aria-hidden="true">⚠</span> Bajo el mínimo OGUC para recintos habitables (2,30 m)</div>}
              <div className="zoom-controls"><button onClick={() => setFirstPerson((current) => !current)}>{firstPerson ? 'Vista orbital' : 'Recorrer espacio'}</button></div>
            </div>
          </div>
          <div className="scene" style={{ position: 'relative' }}>
            <InstructionsPanel editor="3d" />
            <Scene3D
              firstPerson={firstPerson}
              floorPlan={floorPlan}
              furnitureDragging={furnitureDragging}
              onFurnitureDraggingChange={handleFurnitureDraggingChange}
              wallHeight={effectiveWallHeight}
              onMoveFurniture={moveFurniture}
              onSelectFurniture={(item) => setSelectedId(item.id)}
              selectedId={selectedId}
              showRoomLabels={showRoomLabels}
            />
            <div className="canvas-hint">Clic selecciona · arrastra para mover · <kbd>W</kbd> seleccionar · <kbd>E</kbd> bloquear/desbloquear · 🔒 los bloqueados no se mueven</div>
          </div>
        </section>
        <FurnitureDetailPanel item={selected} onChange={updateFurniture} />
      </section>
    </main>
  )
}
