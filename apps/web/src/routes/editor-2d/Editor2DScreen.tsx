import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../../components/Button'
import { exampleRoom } from '../../data/exampleRoom'
import { useProject } from '../../context/ProjectContext'
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts'
import Canvas2D from './Canvas2D'
import { useWallDrawing } from './useWallDrawing'

function calculateArea(points: typeof exampleRoom) {
  return Math.abs(points.reduce((sum, point, index) => {
    const next = points[(index + 1) % points.length]
    return sum + point.x * next.y - next.x * point.y
  }, 0)) / 2
}

export default function Editor2DScreen() {
  const [drawing, setDrawing] = useState(false)
  const [saved, setSaved] = useState(true)
  const { roomPoints: points, setRoomPoints: setPoints } = useProject()
  const { addPoint, closed, draft, reset, undo } = useWallDrawing()
  const [past, setPast] = useState<(typeof exampleRoom)[]>([])
  const [future, setFuture] = useState<(typeof exampleRoom)[]>([])
  const area = useMemo(() => calculateArea(points), [points])

  const updatePoints = useCallback((next: typeof exampleRoom) => {
    setPast((current) => [...current, points])
    setFuture([])
    setPoints(next)
    setSaved(false)
  }, [points, setPoints])

  useEffect(() => {
    if (!closed) return
    updatePoints(closed)
    setDrawing(false)
    reset()
  }, [closed, reset, updatePoints])

  const save = useCallback(() => setSaved(true), [])
  const stopDrawing = useCallback(() => {
    reset()
    setDrawing(false)
  }, [reset])
  const startDrawing = useCallback(() => {
    reset()
    setDrawing(true)
    setSaved(false)
  }, [reset])
  const undoWall = useCallback(() => {
    if (draft.length) {
      undo()
      return
    }
    const previous = past[past.length - 1]
    if (!previous) return
    setPast((current) => current.slice(0, -1))
    setFuture((current) => [...current, points])
    setPoints(previous)
    setSaved(false)
  }, [draft.length, past, points, setPoints, undo])

  const redoWall = useCallback(() => {
    const next = future[future.length - 1]
    if (!next) return
    setFuture((current) => current.slice(0, -1))
    setPast((current) => [...current, points])
    setPoints(next)
    setSaved(false)
  }, [future, points, setPoints])

  useKeyboardShortcuts({
    onEscape: stopDrawing,
    onRedo: redoWall,
    onSave: save,
    onSelect: stopDrawing,
    onUndo: undoWall,
    onWall: startDrawing,
  })

  const finishDrawing = () => {
    if (draft.length >= 3) updatePoints(draft)
    reset()
    setDrawing(false)
  }

  return (
    <main className="editor-shell">
      <header className="topbar">
        <Link to="/" className="brand"><span className="brand-mark">F</span><span>floorplan <b>studio</b></span></Link>
        <div className="project-name">Casa Valle Norte <span>·</span> v0.1</div>
        <div className="top-actions"><Button variant="icon" aria-label="Deshacer" onClick={undoWall} disabled={!draft.length && !past.length}>↶</Button><Button variant="icon" aria-label="Rehacer" onClick={redoWall} disabled={!future.length}>↷</Button><Button variant="secondary" onClick={save}>{saved ? 'Guardado' : 'Guardar'}</Button><div className="avatar">MG</div></div>
      </header>
      <section className="workspace">
        <aside className="sidebar">
          <div className="eyebrow">PROYECTO</div><h1>Casa Valle<br /><em>Norte</em></h1>
          <div className="mode-switch"><Link className="active" to="/editor-2d">2D</Link><Link to="/editor-3d">3D</Link></div>
          <div className="panel-section"><div className="section-heading">Capas</div><button className="layer selected"><span className="layer-dot walls" />Muros <small>{points.length}</small></button><button className="layer"><span className="layer-dot furniture" />Mobiliario <small>3</small></button><button className="layer"><span className="layer-dot openings" />Aberturas <small>0</small></button></div>
          <div className="panel-section tools"><div className="section-heading">Herramientas</div><Button className={`tool ${!drawing ? 'active' : ''}`} onClick={stopDrawing} shortcut="V">◉ Seleccionar</Button><Button className={`tool ${drawing ? 'active' : ''}`} onClick={startDrawing} shortcut="W" tip="Traza los vértices de tus paredes y cierra el polígono">⌁ Dibujar muro</Button></div>
          <div className="sidebar-footer"><span className="status-dot" />{saved ? 'Todos los cambios guardados' : 'Cambios sin guardar'}</div>
        </aside>
        <section className="canvas-area">
          <div className="canvas-toolbar"><div className="toolbar-title">PLANTA · VISTA SUPERIOR</div><div className="zoom-controls"><span>Escala 1:100</span></div></div>
          <div className="scene scene-2d">
            <div className="drawing-grid" />
            <Canvas2D drawing={drawing} points={points} draft={draft} onAddPoint={addPoint} />
            {drawing && <div className="canvas-hint drawing-hint"><span>{draft.length < 3 ? 'Haz clic para agregar vértices' : 'Cierra el polígono cerca del primer punto'}</span><button onClick={finishDrawing}>Terminar muro</button><button onClick={stopDrawing}>Cancelar</button></div>}
            {!drawing && <div className="canvas-hint">Atajos: <kbd>W</kbd> dibujar · <kbd>V</kbd> seleccionar · <kbd>Ctrl + S</kbd> guardar</div>}
          </div>
        </section>
        <aside className="detail-sidebar"><div className="eyebrow">RESUMEN</div><h2>Dimensiones</h2><div className="area-card"><span>Superficie total</span><strong>{area.toFixed(2)} <small>m²</small></strong></div><div className="panel-section"><div className="section-heading">Longitud de muros</div>{points.map((point, index) => {
          const next = points[(index + 1) % points.length]
          return <div className="measurement-row" key={index}><span>Muro {String(index + 1).padStart(2, '0')}</span><strong>{Math.hypot(next.x - point.x, next.y - point.y).toFixed(2)} m</strong></div>
        })}</div><Link className="button button-primary full-button" to="/editor-3d">Ver en 3D <span>→</span></Link></aside>
      </section>
    </main>
  )
}
