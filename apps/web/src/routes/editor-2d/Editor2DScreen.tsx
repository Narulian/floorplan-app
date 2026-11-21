import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  addOpenWalls,
  addRoom,
  calculateArea,
  deleteWallAndMergeRooms,
  getBounds,
  getWallColor,
  getSnapPoint,
  pointOnRoomBoundary,
  samePoint,
  type FloorPlan,
  type Point2D,
  type Room,
} from '@floorplan/shared'
import Button from '../../components/Button'
import LayerIcon from '../../components/LayerIcon'
import QuickGuideModal from '../../components/QuickGuideModal'
import RoomDetailPanel from '../../components/RoomDetailPanel'
import ShareModal from '../../components/ShareModal'
import WallDetailPanel from '../../components/WallDetailPanel'
import { useProject } from '../../context/ProjectContext'
import { FurnitureFromPhotoModal } from '../../features/photo-detection/FurnitureFromPhotoModal'
import { EDITOR_MODE_SHORTCUTS, useKeyboardShortcuts, type EditorMode } from '../../hooks/useKeyboardShortcuts'
import { useRestoreActiveProject } from '../../hooks/useRestoreActiveProject'
import { isLocalTestMode } from '../../lib/projects/projectRepositories'
import Canvas2D from './Canvas2D'
import { useFloorPlanHistory } from './useFloorPlanHistory'
import { useWallDrawing } from './useWallDrawing'
import '../../components/editorWorkspace.css'

export default function Editor2DScreen() {
  const location = useLocation()
  const [mode, setMode] = useState<EditorMode>(() => (
    location.state?.startDrawing ? 'draw-wall' : 'select'
  ))
  const [selectedWallId, setSelectedWallId] = useState<string | null>(null)
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null)
  const [selectedFurnitureId, setSelectedFurnitureId] = useState<string | null>(null)
  const [photoRoomId, setPhotoRoomId] = useState<string | null>(null)
  const [leftPanelOpen, setLeftPanelOpen] = useState(true)
  const [rightPanelOpen, setRightPanelOpen] = useState(true)
  const [guideOpen, setGuideOpen] = useState(Boolean(location.state?.showOnboarding))
  const [shareOpen, setShareOpen] = useState(false)
  const wallDragSnapshotRef = useRef<FloorPlan | null>(null)
  const wallDragChangedRef = useRef(false)
  const {
    floorPlan,
    currentProjectId,
    updateFloorPlan: updateProjectFloorPlan,
    isSaving,
    saveStatus,
    saveNow,
    newProject,
    renameCurrentProject,
    recordFloorPlanSnapshot,
    toggleWallLock,
    toggleFloorLock,
    toggleFurnitureLock,
    updateWallColor,
    updateFloorColor,
    standardizeWallColors,
    standardizeFloorColors,
    moveFurniture,
    applyFurnitureUpdates,
    deleteFurniture,
  } = useProject()
  useRestoreActiveProject()
  const { addPoint, closed, draft, reset, undo: undoDraft } = useWallDrawing()
  const clearSelection = useCallback(() => {
    setSelectedWallId(null)
    setSelectedRoomId(null)
    setSelectedFurnitureId(null)
  }, [])
  const {
    canUndo,
    canRedo,
    updateFloorPlan,
    undo: undoFloorPlan,
    redo: redoWall,
    recordSnapshot,
  } = useFloorPlanHistory({ clearSelection })
  const area = useMemo(
    () => floorPlan.rooms.reduce((sum, room) => sum + calculateArea(room.outline), 0),
    [floorPlan.rooms],
  )
  const furnitureCount = floorPlan.rooms.reduce((sum, room) => sum + room.furniture.length, 0)
  const drawing = mode === 'draw-wall'
  useEffect(() => {
    if (!closed) return
    updateFloorPlan(addRoom(floorPlan, closed))
    reset()
    setMode('select')
  }, [closed, floorPlan, reset, updateFloorPlan])

  const save = saveNow
  const commitDraft = useCallback(() => {
    if (draft.length > 1) updateFloorPlan(addOpenWalls(floorPlan, draft))
    reset()
    setMode('select')
  }, [draft, floorPlan, reset, updateFloorPlan])
  const cancelDrawing = useCallback(() => {
    reset()
    setMode('select')
  }, [reset])
  const startDrawing = useCallback(() => {
    if (mode === 'draw-wall') return
    reset()
    setSelectedWallId(null)
    setSelectedRoomId(null)
    setMode('draw-wall')
  }, [mode, reset])
  const selectMode = useCallback(() => {
    if (mode === 'draw-wall') commitDraft()
    setMode('select')
  }, [commitDraft, mode])
  const toggleSelectedLock = useCallback(() => {
    if (mode !== 'select') return
    if (selectedWallId) toggleWallLock(selectedWallId)
    else if (selectedRoomId) toggleFloorLock(selectedRoomId)
    else if (selectedFurnitureId) toggleFurnitureLock(selectedFurnitureId)
    else return
  }, [mode, selectedFurnitureId, selectedRoomId, selectedWallId, toggleFloorLock, toggleFurnitureLock, toggleWallLock])
  const deleteSelectedWall = useCallback(() => {
    if (!selectedWallId) return
    const selectedWall = floorPlan.walls.find((wall) => wall.id === selectedWallId)
    if (!selectedWall || selectedWall.locked) return
    updateFloorPlan(deleteWallAndMergeRooms(floorPlan, selectedWallId))
    setSelectedWallId(null)
    setSelectedRoomId(null)
  }, [floorPlan, selectedWallId, updateFloorPlan])
  const deleteSelectedFurniture = useCallback(() => {
    if (!selectedFurnitureId) return
    deleteFurniture(selectedFurnitureId)
    setSelectedFurnitureId(null)
  }, [deleteFurniture, selectedFurnitureId])
  const deleteSelectedRoom = useCallback(() => {
    if (!selectedRoomId) return
    const room = floorPlan.rooms.find((item) => item.id === selectedRoomId)
    const hasLockedContents = room?.furniture.some((item) => item.locked)
      || floorPlan.walls.some((wall) => wall.locked && wall.roomIds.includes(selectedRoomId))
    if (hasLockedContents) return
    updateFloorPlan({
      ...floorPlan,
      rooms: floorPlan.rooms.filter((room) => room.id !== selectedRoomId),
      walls: floorPlan.walls
        .map((wall) => ({ ...wall, roomIds: wall.roomIds.filter((roomId) => roomId !== selectedRoomId) }))
        .filter((wall) => wall.roomIds.length > 0 || wall.locked),
    })
    setSelectedRoomId(null)
    setSelectedWallId(null)
  }, [floorPlan, selectedRoomId, updateFloorPlan])
  const deleteSelection = useCallback(() => {
    if (selectedWallId) deleteSelectedWall()
    else if (selectedFurnitureId) deleteSelectedFurniture()
    else deleteSelectedRoom()
  }, [deleteSelectedFurniture, deleteSelectedRoom, deleteSelectedWall, selectedFurnitureId, selectedWallId])
  const undoWall = useCallback(() => {
    if (draft.length) {
      undoDraft()
      return
    }
    undoFloorPlan()
  }, [draft.length, undoDraft, undoFloorPlan])

  useKeyboardShortcuts({
    onDelete: deleteSelection,
    onCancel: cancelDrawing,
    onEnter: commitDraft,
    onModeChange: (nextMode) => {
      if (nextMode === 'draw-wall') startDrawing()
      else selectMode()
    },
    mode,
    onRedo: redoWall,
    onSave: save,
    onToggleLock: toggleSelectedLock,
    onUndo: undoWall,
  })

  const finishDrawing = commitDraft
  const snapPoint = useCallback(
    (point: Point2D) => getSnapPoint(point, floorPlan, draft),
    [draft, floorPlan],
  )
  const closesRoom = useCallback((start: Point2D, end: Point2D) => (
    !samePoint(start, end)
    && floorPlan.rooms.some((room) => pointOnRoomBoundary(start, room) && pointOnRoomBoundary(end, room))
  ), [floorPlan.rooms])
  const selectedWall = floorPlan.walls.find((wall) => wall.id === selectedWallId) ?? null
  const selectedRoom = floorPlan.rooms.find((room) => room.id === selectedRoomId) ?? null
  const selectedFurniture = floorPlan.rooms.flatMap((room) => room.furniture).find((item) => item.id === selectedFurnitureId) ?? null
  const photoRoom = floorPlan.rooms.find((room) => room.id === photoRoomId) ?? null
  const standardWallColor = selectedWall
    ? getWallColor(selectedWall, floorPlan.rooms)
    : selectedRoom
      ? (() => {
          const wall = floorPlan.walls.find((item) => item.roomIds.includes(selectedRoom.id))
          return wall ? getWallColor(wall, floorPlan.rooms) : null
        })()
      : null
  const standardFloorColor = selectedRoom ? selectedRoom.floorColor ?? '#e7eee9' : null

  const onWallDragStart = useCallback(() => {
    wallDragSnapshotRef.current = floorPlan
    wallDragChangedRef.current = false
  }, [floorPlan])

  const onWallDragEnd = useCallback(() => {
    const snapshot = wallDragSnapshotRef.current
    if (snapshot && wallDragChangedRef.current) {
      recordSnapshot(snapshot)
    }
    wallDragSnapshotRef.current = null
    wallDragChangedRef.current = false
  }, [recordSnapshot])

  const onWallDragMove = useCallback((wallId: string, pointer: Point2D) => {
    updateProjectFloorPlan((current) => {
      const wall = current.walls.find((candidate) => candidate.id === wallId)
      if (!wall || wall.locked) return current
      const dx = wall.end.x - wall.start.x
      const dy = wall.end.y - wall.start.y
      const length = Math.hypot(dx, dy)
      if (length < 0.001) return current
      const normalX = -dy / length
      const normalY = dx / length
      const midpointX = (wall.start.x + wall.end.x) / 2
      const midpointY = (wall.start.y + wall.end.y) / 2
      const projection = ((pointer.x - midpointX) * normalX) + ((pointer.y - midpointY) * normalY)
      const translation = { x: normalX * projection, y: normalY * projection }
      if (Math.hypot(translation.x, translation.y) < 0.001) return current
      const movedStart = { x: wall.start.x + translation.x, y: wall.start.y + translation.y }
      const movedEnd = { x: wall.end.x + translation.x, y: wall.end.y + translation.y }
      const affectedRooms = current.rooms.filter((room) => wall.roomIds.includes(room.id))
      if (!affectedRooms.length) {
        wallDragChangedRef.current = true
        return {
          ...current,
          walls: current.walls.map((candidate) => candidate.id === wallId ? { ...candidate, start: movedStart, end: movedEnd } : candidate),
        }
      }

      const nextRooms = current.rooms.map((room) => {
        if (!wall.roomIds.includes(room.id)) return room
        const outline = room.outline.map((point) => (
          samePoint(point, wall.start) || samePoint(point, wall.end)
            ? { x: point.x + translation.x, y: point.y + translation.y }
            : point
        ))
        if (calculateArea(outline) < 0.2) return null
        const movedFurniture = room.furniture.map((item) => ({
          ...item,
          position: [item.position[0] + translation.x, item.position[1], item.position[2] + translation.y] as [number, number, number],
        }))
        return { ...room, outline, furniture: movedFurniture }
      })

      if (nextRooms.some((room) => room === null)) return current
      wallDragChangedRef.current = true
      return {
        ...current,
        rooms: nextRooms.filter(Boolean) as Room[],
        walls: current.walls.map((candidate) => candidate.id === wallId ? { ...candidate, start: movedStart, end: movedEnd } : candidate),
      }
    })
  }, [updateProjectFloorPlan])

  const onFurnitureDragStart = useCallback(() => {
    recordFloorPlanSnapshot(floorPlan)
  }, [floorPlan, recordFloorPlanSnapshot])

  const onFurnitureDragMove = useCallback((itemId: string, position: [number, number, number]) => {
    const item = floorPlan.rooms.flatMap((room) => room.furniture).find((candidate) => candidate.id === itemId)
    if (!item || item.locked) return
    moveFurniture(itemId, position)
  }, [floorPlan.rooms, moveFurniture])

  const onFurnitureDragEnd = useCallback((itemId: string, position: [number, number, number]) => {
    const item = floorPlan.rooms.flatMap((room) => room.furniture).find((candidate) => candidate.id === itemId)
    if (!item) return
    moveFurniture(itemId, position)
  }, [floorPlan.rooms, moveFurniture])

  return (
    <main className="editor-shell">
      <header className="topbar">
        <Link to="/" className="brand"><span className="brand-mark">F</span><span>floorplan <b>studio</b></span></Link>
        <div className="project-name">{floorPlan.name} <span>·</span> piso {floorPlan.level}</div>
        <div className="top-actions"><Button variant="icon" aria-label="Deshacer" onClick={undoWall} disabled={!draft.length && !canUndo}>↶</Button><Button variant="icon" aria-label="Rehacer" onClick={redoWall} disabled={!canRedo}><span>↷</span></Button><Button variant="secondary" onClick={() => void save()} disabled={isSaving || saveStatus === 'Sin cambios' || saveStatus === 'Guardado'} aria-live="polite">{saveStatus}</Button><Button variant="secondary" disabled={!currentProjectId || isLocalTestMode} title={isLocalTestMode ? 'Disponible solo con proyectos guardados en tu cuenta' : !currentProjectId ? 'Abre un proyecto desde Inicio para poder compartirlo' : undefined} onClick={() => setShareOpen(true)}>Compartir</Button><div className="avatar">N</div></div>
      </header>
      <section className="workspace">
        {leftPanelOpen ? <aside className="sidebar">
          <button className="panel-collapse" type="button" aria-label="Contraer panel de capas" onClick={() => setLeftPanelOpen(false)}>‹</button>
          <div className="eyebrow">PROYECTO</div><h1>{floorPlan.name}</h1>
          <div className="mode-switch"><Link className="active" to="/editor-2d">2D</Link><Link to="/editor-3d">3D</Link></div>
          <div className="panel-section"><div className="section-heading">Capas</div><button className="layer selected"><LayerIcon kind="walls" />Muros <small>{floorPlan.walls.length}</small></button><button className="layer"><LayerIcon kind="furniture" />Mobiliario <small>{furnitureCount}</small></button><button className="layer"><LayerIcon kind="openings" />Aberturas <small>0</small></button></div>
          <div className="panel-section editor-mode-section">
            <div className="section-heading" id="editor-tools-heading">Herramienta</div>
            <div className="active-mode-label" role="status">Modo activo: {drawing ? 'Generar pared' : 'Seleccionar'}</div>
            <div className="editor-mode-toolbar" role="group" aria-labelledby="editor-tools-heading">
              <Button aria-pressed={!drawing} className={`tool ${!drawing ? 'active' : ''}`} onClick={selectMode} shortcut={EDITOR_MODE_SHORTCUTS.select.toUpperCase()} title="Seleccionar paredes y recintos">◉ Seleccionar</Button>
              <Button aria-pressed={drawing} className={`tool ${drawing ? 'active' : ''}`} onClick={startDrawing} shortcut={EDITOR_MODE_SHORTCUTS.drawWall.toUpperCase()} title="Generar pared; ajusta los extremos a paredes o esquinas cercanas">⌁ Generar pared</Button>
            </div>
          </div>
          <div className="panel-section editor-action-section" role="group" aria-labelledby="editor-action-heading">
            <div className="section-heading" id="editor-action-heading">Acción</div>
            <Button
              className="lock-action-button"
              onClick={toggleSelectedLock}
              shortcut={EDITOR_MODE_SHORTCUTS.toggleLock.toUpperCase()}
              disabled={(!selectedWall && !selectedRoom && !selectedFurniture) || drawing}
              title="Bloquear o desbloquear el elemento seleccionado"
            >
              {!selectedWall && !selectedRoom && !selectedFurniture
                ? 'Selecciona un elemento'
                : selectedWall?.locked || selectedRoom?.floorLocked || selectedFurniture?.locked
                  ? `Bloqueado · Desbloquear ${selectedWall ? 'muro' : selectedRoom ? 'suelo' : 'mueble'}`
                  : `Desbloqueado · Bloquear ${selectedWall ? 'muro' : selectedRoom ? 'suelo' : 'mueble'}`}
            </Button>
          </div>
          <div className="sidebar-footer" aria-live="polite"><span className={`status-dot${saveStatus.startsWith('Error') ? ' status-dot-error' : ''}`} />{saveStatus.startsWith('Error') ? <button className="save-retry" type="button" onClick={() => void saveNow()}>{saveStatus}</button> : saveStatus}</div>
        </aside> : <button className="panel-reopen panel-reopen-left" type="button" aria-label="Expandir panel de capas" onClick={() => setLeftPanelOpen(true)}>›</button>}
        <section className="canvas-area">
          <div className="canvas-toolbar">
            <div className="toolbar-title">PISO {floorPlan.level} · VISTA SUPERIOR</div>
            <div className="zoom-controls">
              <Button variant="secondary" onClick={() => setGuideOpen(true)}>Guía rápida</Button>
              <span>{floorPlan.rooms.length} habitaciones</span>
              <Button variant="secondary" disabled={!standardWallColor} onClick={() => {
                if (!standardWallColor) return
                standardizeWallColors(standardWallColor)
              }}>
                Estandarizar paredes
              </Button>
              <Button variant="secondary" disabled={!standardFloorColor} onClick={() => {
                if (!standardFloorColor) return
                standardizeFloorColors(standardFloorColor)
              }}>Estandarizar suelos</Button>
            </div>
          </div>
          <div className="scene scene-2d" style={{ position: 'relative' }}>
            <div className="drawing-grid" />
            <Canvas2D
              drawing={drawing}
              floorPlan={floorPlan}
              draft={draft}
              selectedWallId={selectedWallId}
              selectedRoomId={selectedRoomId}
              onAddPoint={addPoint}
              onSelectWall={(wallId) => {
                setSelectedWallId(wallId)
                setSelectedRoomId(null)
                setSelectedFurnitureId(null)
              }}
              onSelectRoom={(roomId) => {
                setSelectedRoomId(roomId)
                setSelectedWallId(null)
                setSelectedFurnitureId(null)
              }}
              onSelectFurniture={(itemId) => {
                setSelectedFurnitureId(itemId)
                setSelectedWallId(null)
                setSelectedRoomId(null)
              }}
              selectedFurnitureId={selectedFurnitureId}
              onFurnitureDragStart={onFurnitureDragStart}
              onFurnitureDragMove={onFurnitureDragMove}
              onFurnitureDragEnd={onFurnitureDragEnd}
              onWallDragStart={onWallDragStart}
              onWallDragMove={onWallDragMove}
              onWallDragEnd={onWallDragEnd}
              snapPoint={snapPoint}
              closesRoom={closesRoom}
            />
            {drawing && <div className="canvas-hint drawing-hint"><span>{draft.length < 1 ? 'Haz clic para iniciar una pared' : 'Enter confirma esta pared · Esc cancela el trazo'}</span><button onClick={finishDrawing} disabled={draft.length < 2}>Confirmar pared</button><button onClick={cancelDrawing}>Cancelar</button></div>}
            {!drawing && <div className="canvas-hint">Clic en pared, recinto o mueble para seleccionar · <kbd>Supr</kbd> eliminar · <kbd>E</kbd> bloquear</div>}
          </div>
        </section>
        {rightPanelOpen ? <aside className="detail-sidebar">
          <div className="detail-panel-header">
            <div className="eyebrow">RESUMEN</div>
            <button className="panel-collapse" type="button" aria-label="Contraer panel de detalles" onClick={() => setRightPanelOpen(false)}>›</button>
          </div>
          <h2>{selectedFurniture ? 'Mueble seleccionado' : selectedWall ? 'Muro seleccionado' : selectedRoom ? 'Recinto seleccionado' : 'Piso completo'}</h2>
          <div className="area-card"><span>Superficie total</span><strong>{area.toFixed(2)} <small>m²</small></strong></div>
          {selectedFurniture ? (
            <>
              <div className="panel-section">
                <div className="section-heading">{selectedFurniture.category.toUpperCase()}</div>
                <div className="measurement-row"><span>{selectedFurniture.name}</span><strong>{selectedFurniture.size[0].toFixed(2)} × {selectedFurniture.size[2].toFixed(2)} m</strong></div>
                {selectedFurniture.locked && <div className="detail-tip">Desbloquea el mueble con <kbd>E</kbd> antes de eliminarlo.</div>}
              </div>
              <Button variant="secondary" className="full-button" onClick={toggleSelectedLock}>
                {selectedFurniture.locked ? 'Desbloquear mueble' : 'Bloquear mueble'}
              </Button>
              <Button className="button-primary full-button" onClick={deleteSelectedFurniture} disabled={selectedFurniture.locked}>
                Eliminar mueble
              </Button>
            </>
          ) : selectedWall ? (
            <>
              <WallDetailPanel
                wall={selectedWall}
                rooms={floorPlan.rooms}
                color={getWallColor(selectedWall, floorPlan.rooms)}
                onColorChange={(color) => {
                  updateWallColor(selectedWall.id, color)
                }}
                onToggleLock={toggleSelectedLock}
              />
              <Button className="button-primary full-button" onClick={deleteSelectedWall} disabled={selectedWall.locked}>Eliminar muro</Button>
            </>
          ) : selectedRoom ? (
            <>
              <RoomDetailPanel
                room={selectedRoom}
                surface={calculateArea(selectedRoom.outline)}
                furniture={selectedRoom.furniture}
                onRecognizeFromPhoto={() => setPhotoRoomId(selectedRoom.id)}
                onFloorColorChange={(color) => {
                  updateFloorColor(selectedRoom.id, color)
                }}
                onToggleFloorLock={toggleSelectedLock}
              />
              {(selectedRoom.furniture.some((item) => item.locked) || floorPlan.walls.some((wall) => wall.locked && wall.roomIds.includes(selectedRoom.id))) && <div className="detail-tip">Desbloquea sus elementos antes de eliminar este recinto.</div>}
              <Button
                className="button-primary full-button"
                onClick={deleteSelectedRoom}
                disabled={selectedRoom.furniture.some((item) => item.locked) || floorPlan.walls.some((wall) => wall.locked && wall.roomIds.includes(selectedRoom.id))}
              >
                Eliminar recinto
              </Button>
            </>
          ) : (
            <>
              <div className="panel-section"><div className="section-heading">Habitaciones</div>{floorPlan.rooms.map((room) => <button className="measurement-row room-select-row" key={room.id} onClick={() => setSelectedRoomId(room.id)}><span>{room.name}</span><strong>{calculateArea(room.outline).toFixed(2)} m²</strong></button>)}</div>
              <div className="detail-empty">Selecciona una habitación para eliminarla o un muro para editarlo. Las habitaciones y sus muebles se eliminan juntos.</div>
            </>
          )}
          <Link className="button button-primary full-button" to="/editor-3d">Ver en 3D <span>→</span></Link>
        </aside> : <button className="panel-reopen panel-reopen-right" type="button" aria-label="Expandir panel de detalles" onClick={() => setRightPanelOpen(true)}>‹</button>}
      </section>
      {guideOpen && <QuickGuideModal editor="2d" onClose={() => setGuideOpen(false)} />}
      {shareOpen && currentProjectId && (
        <ShareModal
          projectId={currentProjectId}
          projectName={floorPlan.name}
          onClose={() => setShareOpen(false)}
        />
      )}
      {photoRoom && photoRoomId && (
        <FurnitureFromPhotoModal
          roomId={photoRoomId}
          roomBounds={getBounds(photoRoom.outline)}
          onApplyFurniture={applyFurnitureUpdates}
          onClose={() => setPhotoRoomId(null)}
        />
      )}
    </main>
  )
}
