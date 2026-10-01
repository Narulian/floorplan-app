import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { ALTURA_MINIMA_RECINTO_HABITABLE } from '../../../../../packages/shared/src/normativa'
import Button from '../../components/Button'
import { type FurnitureItem } from '../../data/exampleFurniture'
import { useProject } from '../../context/ProjectContext'
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts'
import FurnitureDetailPanel from './FurnitureDetailPanel'
import Scene3D from './Scene3D'

export default function Editor3DScreen() {
  const { furniture, setFurniture, roomPoints } = useProject()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [firstPerson, setFirstPerson] = useState(false)
  const [wallHeightInput, setWallHeightInput] = useState(String(ALTURA_MINIMA_RECINTO_HABITABLE))
  const [saved, setSaved] = useState(true)
  const wallHeight = Number(wallHeightInput)
  const hasDefinedWallHeight = wallHeightInput.trim() !== '' && Number.isFinite(wallHeight) && wallHeight > 0
  const effectiveWallHeight = hasDefinedWallHeight ? wallHeight : ALTURA_MINIMA_RECINTO_HABITABLE
  const wallHeightWarning = hasDefinedWallHeight && wallHeight < ALTURA_MINIMA_RECINTO_HABITABLE
  const selected = furniture.find((item) => item.id === selectedId) ?? null
  const save = useCallback(() => setSaved(true), [])
  useKeyboardShortcuts({ onEscape: () => setSelectedId(null), onSave: save })

  const updateFurniture = (updated: FurnitureItem) => {
    setFurniture((items) => items.map((item) => item.id === updated.id ? updated : item))
    setSaved(false)
  }

  return (
    <main className="editor-shell">
      <header className="topbar"><Link to="/" className="brand"><span className="brand-mark">F</span><span>floorplan <b>studio</b></span></Link><div className="project-name">Casa Valle Norte <span>·</span> v0.1</div><div className="top-actions"><Button variant="secondary" onClick={save}>{saved ? 'Guardado' : 'Guardar'}</Button><div className="avatar">MG</div></div></header>
      <section className="workspace">
        <aside className="sidebar"><div className="eyebrow">PROYECTO</div><h1>Casa Valle<br /><em>Norte</em></h1><div className="mode-switch"><Link to="/editor-2d">2D</Link><Link className="active" to="/editor-3d">3D</Link></div><div className="panel-section"><div className="section-heading">Capas</div><button className="layer"><span className="layer-dot walls" />Muros <small>{roomPoints.length}</small></button><button className="layer selected"><span className="layer-dot furniture" />Mobiliario <small>{furniture.length}</small></button><button className="layer"><span className="layer-dot openings" />Aberturas <small>0</small></button></div><div className="panel-section tools"><div className="section-heading">Cámara</div><Button className={`tool ${!firstPerson ? 'active' : ''}`} onClick={() => setFirstPerson(false)}>◎ Orbital</Button><Button className={`tool ${firstPerson ? 'active' : ''}`} onClick={() => setFirstPerson(true)}>⌖ Primera persona</Button></div><div className="sidebar-footer"><span className="status-dot" />{saved ? 'Todos los cambios guardados' : 'Cambios sin guardar'}</div></aside>
        <section className="canvas-area"><div className="canvas-toolbar"><div className="toolbar-title">CASA VALLE NORTE · VISTA 3D</div><div className="canvas-toolbar-controls"><label className="wall-height-control">Altura de muros<input aria-label="Altura de muros en metros" type="number" min="0.1" step="0.1" value={wallHeightInput} onChange={(event) => setWallHeightInput(event.currentTarget.value)} /><span>m</span></label>{wallHeightWarning && <div className="wall-height-warning" role="status"><span aria-hidden="true">⚠</span> Bajo el mínimo OGUC para recintos habitables (2,30 m)</div>}<div className="zoom-controls"><button onClick={() => setFirstPerson((current) => !current)}>{firstPerson ? 'Vista orbital' : 'Recorrer espacio'}</button></div></div></div><div className="scene"><Scene3D firstPerson={firstPerson} furniture={furniture} wallHeight={effectiveWallHeight} onSelectFurniture={(item) => setSelectedId(item.id)} points={roomPoints} selectedId={selectedId} /><div className="canvas-hint">Arrastra para orbitar · rueda para acercar · clic en un mueble para editar</div></div></section>
        <FurnitureDetailPanel item={selected} onChange={updateFurniture} />
      </section>
    </main>
  )
}
