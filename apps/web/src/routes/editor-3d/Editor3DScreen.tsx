import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { calculateArea, findSpawnPoint, getBounds, getWallColor } from '@floorplan/shared'
import { ALTURA_MINIMA_RECINTO_HABITABLE } from '../../../../../packages/shared/src/normativa'
import type { FurnitureItem } from '@floorplan/shared'
import Button from '../../components/Button'
import LayerIcon from '../../components/LayerIcon'
import QuickGuideModal from '../../components/QuickGuideModal'
import RoomDetailPanel from '../../components/RoomDetailPanel'
import ShareModal from '../../components/ShareModal'
import WallDetailPanel from '../../components/WallDetailPanel'
import { FEATURES } from '../../config/features'
import { useProject } from '../../context/ProjectContext'
import { FurnitureFromPhotoModal } from '../../features/photo-detection/FurnitureFromPhotoModal'
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts'
import { useRestoreActiveProject } from '../../hooks/useRestoreActiveProject'
import { isLocalTestMode } from '../../lib/projects/projectRepositories'
import FurnitureDetailPanel from './FurnitureDetailPanel'
import Scene3D from './Scene3D'
import usePresentationMode from './usePresentationMode'
import '../../components/editorWorkspace.css'

export default function Editor3DScreen() {
  const location = useLocation()
  const {
    floorPlan,
    currentProjectId,
    moveFurniture,
    updateFurniture: updateFurnitureInContext,
    updateWallHeight,
    recordFloorPlanSnapshot,
    isSaving,
    saveStatus,
    saveNow,
    newProject,
    renameCurrentProject,
    canUndo,
    canRedo,
    undoFloorPlan,
    redoFloorPlan,
    toggleFurnitureLock,
    toggleWallLock,
    toggleFloorLock,
    updateWallColor,
    updateFloorColor,
    standardizeWallColors,
    standardizeFloorColors,
    addFurniture,
  } = useProject()
  useRestoreActiveProject()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null)
  const [selectedWallId, setSelectedWallId] = useState<string | null>(null)
  const [photoRoomId, setPhotoRoomId] = useState<string | null>(null)
  const [firstPerson, setFirstPerson] = useState(false)
  const [touchMode, setTouchMode] = useState(() => (
    typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches
  ))
  const [firstPersonResetKey, setFirstPersonResetKey] = useState(0)
  const [firstPersonNotice, setFirstPersonNotice] = useState(false)
  const [showRoomLabels, setShowRoomLabels] = useState(true)
  const [furnitureDragging, setFurnitureDragging] = useState(false)
  const [wallHeightInput, setWallHeightInput] = useState(String(floorPlan.wallHeightMeters ?? ALTURA_MINIMA_RECINTO_HABITABLE))
  const [leftPanelOpen, setLeftPanelOpen] = useState(true)
  const [rightPanelOpen, setRightPanelOpen] = useState(true)
  const [guideOpen, setGuideOpen] = useState(Boolean(location.state?.showOnboarding))
  const [shareOpen, setShareOpen] = useState(false)
  const { isPresenting, enter, exit } = usePresentationMode()
  const panelStateBeforePresentation = useRef({ leftPanelOpen, rightPanelOpen })
  const spawnPoint = useMemo(() => findSpawnPoint(floorPlan), [floorPlan])
  const furniture = useMemo(() => floorPlan.rooms.flatMap((room) => room.furniture), [floorPlan.rooms])
  const furnitureCount = furniture.length
  const wallHeight = Number(wallHeightInput)
  const hasDefinedWallHeight = wallHeightInput.trim() !== '' && Number.isFinite(wallHeight) && wallHeight > 0
  const effectiveWallHeight = hasDefinedWallHeight ? wallHeight : ALTURA_MINIMA_RECINTO_HABITABLE
  const wallHeightWarning = hasDefinedWallHeight && wallHeight < ALTURA_MINIMA_RECINTO_HABITABLE
  const selected = furniture.find((item) => item.id === selectedId) ?? null
  const selectedRoom = floorPlan.rooms.find((room) => room.id === selectedRoomId) ?? null
  const selectedWall = floorPlan.walls.find((wall) => wall.id === selectedWallId) ?? null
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
  const savedWallHeight = floorPlan.wallHeightMeters ?? ALTURA_MINIMA_RECINTO_HABITABLE
  useEffect(() => {
    setWallHeightInput(String(savedWallHeight))
  }, [savedWallHeight])
  useEffect(() => {
    if (!firstPersonNotice) return
    const timeout = window.setTimeout(() => setFirstPersonNotice(false), 3000)
    return () => window.clearTimeout(timeout)
  }, [firstPersonNotice])
  const handleFurnitureAddition = useCallback((
    roomId: string,
    item: FurnitureItem,
    source: 'manual' | 'photo',
  ) => {
    if (source === 'manual' && !FEATURES.manualFurniture) return
    addFurniture(roomId, item)
  }, [addFurniture])
  const save = saveNow
  const handleFurnitureDraggingChange = useCallback((dragging: boolean) => setFurnitureDragging(dragging), [])
  const handleFurnitureMoveStart = useCallback(() => {
    recordFloorPlanSnapshot(floorPlan)
  }, [floorPlan, recordFloorPlanSnapshot])
  const handleWallHeightBlur = useCallback(() => {
    const height = Number(wallHeightInput)
    if (!Number.isFinite(height) || height <= 0) {
      setWallHeightInput(String(savedWallHeight))
      return
    }
    if (height !== savedWallHeight) updateWallHeight(height)
  }, [savedWallHeight, updateWallHeight, wallHeightInput])
  const undo = useCallback(() => {
    if (!canUndo) return
    undoFloorPlan()
    setSelectedId(null)
    setSelectedRoomId(null)
    setSelectedWallId(null)
  }, [canUndo, undoFloorPlan])
  const redo = useCallback(() => {
    if (!canRedo) return
    redoFloorPlan()
    setSelectedId(null)
    setSelectedRoomId(null)
    setSelectedWallId(null)
  }, [canRedo, redoFloorPlan])
  const goToFirstPersonStart = useCallback(() => {
    setFirstPerson(true)
    setFirstPersonResetKey((current) => current + 1)
    setFirstPersonNotice(spawnPoint === null)
  }, [spawnPoint])
  const enterPresentationMode = useCallback(() => {
    panelStateBeforePresentation.current = { leftPanelOpen, rightPanelOpen }
    setLeftPanelOpen(false)
    setRightPanelOpen(false)
    setSelectedId(null)
    setSelectedRoomId(null)
    setSelectedWallId(null)
    setPhotoRoomId(null)
    setGuideOpen(false)
    setFurnitureDragging(false)
    enter()
  }, [enter, leftPanelOpen, rightPanelOpen])
  const exitPresentationMode = useCallback(() => {
    exit()
    setLeftPanelOpen(panelStateBeforePresentation.current.leftPanelOpen)
    setRightPanelOpen(panelStateBeforePresentation.current.rightPanelOpen)
  }, [exit])
  useEffect(() => {
    if (!isPresenting) return
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || document.pointerLockElement) return
      event.preventDefault()
      exitPresentationMode()
    }
    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [exitPresentationMode, isPresenting])
  useKeyboardShortcuts({
    enabled: !isPresenting && !firstPerson,
    mode: 'select',
    onModeChange: (nextMode) => {
      if (nextMode === 'select') {
        setSelectedId(null)
        setSelectedRoomId(null)
        setSelectedWallId(null)
      }
    },
    onCancel: () => {
      setSelectedId(null)
      setSelectedRoomId(null)
      setSelectedWallId(null)
    },
    onSave: save,
    onUndo: undo,
    onRedo: redo,
    onToggleLock: () => {
      if (selectedWall) toggleWallLock(selectedWall.id)
      else if (selectedRoom) toggleFloorLock(selectedRoom.id)
      else if (selected) toggleFurnitureLock(selected.id)
      else return
    },
  })

  return (
    <main className={`editor-shell${isPresenting ? ' presentation-mode' : ''}`}>
      {!isPresenting && <header className="topbar">
        <Link to="/" className="brand"><span className="brand-mark">F</span><span>floorplan <b>studio</b></span></Link>
        <div className="project-name">{floorPlan.name} <span>·</span> piso {floorPlan.level}</div>
        <div className="top-actions"><Button variant="icon" aria-label="Deshacer" onClick={undo} disabled={!canUndo}>↶</Button><Button variant="icon" aria-label="Rehacer" onClick={redo} disabled={!canRedo}>↷</Button><Button variant="secondary" onClick={() => void saveNow()} disabled={isSaving || saveStatus === 'Sin cambios' || saveStatus === 'Guardado'} aria-live="polite">{saveStatus}</Button><Button variant="secondary" disabled={!currentProjectId || isLocalTestMode} title={isLocalTestMode ? 'Disponible solo con proyectos guardados en tu cuenta' : !currentProjectId ? 'Abre un proyecto desde Inicio para poder compartirlo' : undefined} onClick={() => setShareOpen(true)}>Compartir</Button><Button variant="secondary" className="presentation-entry-button" aria-label="Activar modo presentación" title="Modo presentación" tip="Abrir vista limpia" onClick={enterPresentationMode}><svg aria-hidden="true" viewBox="0 0 20 20"><path d="M3 3h5v2H5v3H3V3Zm9 0h5v5h-2V5h-3V3ZM3 12h2v3h3v2H3v-5Zm12 0h2v5h-5v-2h3v-3Z" /></svg><span>Modo presentación</span></Button><div className="avatar">N</div></div>
      </header>}
      <section className={`workspace${isPresenting ? ' presentation-workspace' : ''}`}>
        {leftPanelOpen && !isPresenting ? <aside className="sidebar">
          <button className="panel-collapse" type="button" aria-label="Contraer panel de capas" onClick={() => setLeftPanelOpen(false)}>‹</button>
          <div className="eyebrow">PROYECTO</div><h1>{floorPlan.name}</h1>
          <div className="mode-switch"><Link to="/editor-2d">2D</Link><Link className="active" to="/editor-3d">3D</Link></div>
          <div className="panel-section">
            <div className="section-heading">Capas</div>
            <button className="layer"><LayerIcon kind="walls" />Muros <small>{floorPlan.walls.length}</small></button>
            <button className="layer selected"><LayerIcon kind="furniture" />Mobiliario <small>{furnitureCount}</small></button>
            <button className="layer"><LayerIcon kind="openings" />Aberturas <small>0</small></button>
          </div>
          <div className="panel-section tools"><div className="section-heading">Cámara</div><Button className={`tool ${!firstPerson ? 'active' : ''}`} onClick={() => setFirstPerson(false)}>◎ Orbital</Button><Button className={`tool ${firstPerson ? 'active' : ''}`} onClick={goToFirstPersonStart}>⌖ Primera persona</Button></div>
          <div className="panel-section tools">
            <div className="section-heading">Etiquetas</div>
            <Button className={`tool ${showRoomLabels ? 'active' : ''}`} onClick={() => setShowRoomLabels((current) => !current)}>
              {showRoomLabels ? 'Ocultar etiquetas' : 'Mostrar etiquetas'}
            </Button>
          </div>
          <div className="sidebar-footer" aria-live="polite"><span className={`status-dot${saveStatus.startsWith('Error') ? ' status-dot-error' : ''}`} />{saveStatus.startsWith('Error') ? <button className="save-retry" type="button" onClick={() => void saveNow()}>{saveStatus}</button> : saveStatus}</div>
        </aside> : !isPresenting && <button className="panel-reopen panel-reopen-left" type="button" aria-label="Expandir panel de capas" onClick={() => setLeftPanelOpen(true)}>›</button>}
        <section className={`canvas-area${isPresenting ? ' presentation-canvas-area' : ''}`}>
          {!isPresenting && <div className="canvas-toolbar">
            <div className="toolbar-title">PISO {floorPlan.level} · VISTA 3D</div>
            <div className="canvas-toolbar-controls">
              <label className="wall-height-control">Altura de muros<input aria-label="Altura de muros en metros" type="number" min="0.1" step="0.1" value={wallHeightInput} onChange={(event) => setWallHeightInput(event.currentTarget.value)} onBlur={handleWallHeightBlur} /><span>m</span></label>
              {wallHeightWarning && <div className="wall-height-warning" role="status"><span aria-hidden="true">⚠</span> Bajo el mínimo OGUC para recintos habitables (2,30 m)</div>}
              <Button variant="secondary" onClick={() => setGuideOpen(true)}>Guía rápida</Button>
              <div className="zoom-controls">
                <Button variant="secondary" disabled={!standardWallColor} onClick={() => {
                  if (!standardWallColor) return
                  standardizeWallColors(standardWallColor)
                }}>Estandarizar paredes</Button>
                <Button variant="secondary" disabled={!standardFloorColor} onClick={() => {
                  if (!standardFloorColor) return
                  standardizeFloorColors(standardFloorColor)
                }}>Estandarizar suelos</Button>
                {firstPerson && <button type="button" aria-label="Volver al inicio" onClick={goToFirstPersonStart}>Volver al inicio</button>}
                <button onClick={() => firstPerson ? setFirstPerson(false) : goToFirstPersonStart()}>{firstPerson ? 'Vista orbital' : 'Recorrer espacio'}</button>
              </div>
            </div>
          </div>}
          <div className={`scene${isPresenting ? ' presentation-scene' : ''}${firstPerson && touchMode ? ' touch-first-person' : ''}`}>
            <Scene3D
              firstPerson={firstPerson}
              spawnPoint={spawnPoint}
              firstPersonResetKey={firstPersonResetKey}
              onTouchModeChange={setTouchMode}
              interactionEnabled={!isPresenting}
              floorPlan={floorPlan}
              furnitureDragging={furnitureDragging}
              onFurnitureDraggingChange={handleFurnitureDraggingChange}
              wallHeight={effectiveWallHeight}
              onFurnitureMoveStart={handleFurnitureMoveStart}
              onMoveFurniture={moveFurniture}
              onSelectFurniture={(item) => {
                setSelectedId(item.id)
                setSelectedRoomId(null)
                setSelectedWallId(null)
              }}
              onSelectRoom={(roomId) => {
                setSelectedRoomId(roomId)
                setSelectedId(null)
                setSelectedWallId(null)
              }}
              onSelectWall={(wallId) => {
                setSelectedWallId(wallId)
                setSelectedRoomId(null)
                setSelectedId(null)
              }}
              selectedRoomId={selectedRoomId}
              selectedWallId={selectedWallId}
              selectedId={selectedId}
              showRoomLabels={showRoomLabels}
            />
            {!isPresenting && !firstPerson && <div className="canvas-hint">Clic selecciona · arrastra para mover · <kbd>Q</kbd> seleccionar · <kbd>E</kbd> bloquear/desbloquear</div>}
            {firstPerson && !isPresenting && !touchMode && <div className="first-person-hint">Flechas: moverse y girar · Mouse: mirar</div>}
            {firstPersonNotice && <div className="first-person-notice" role="status">Este plano aún no tiene habitaciones</div>}
            {isPresenting && <>
              <div className="presentation-controls" role="group" aria-label="Controles de visualización">
                <button type="button" aria-label="Cámara orbital" aria-pressed={!firstPerson} onClick={() => setFirstPerson(false)}>Orbital</button>
                <button type="button" aria-label="Cámara en primera persona" aria-pressed={firstPerson} onClick={goToFirstPersonStart}>Primera persona</button>
                {firstPerson && <button type="button" aria-label="Volver al inicio" onClick={goToFirstPersonStart}>Volver al inicio</button>}
                <button type="button" aria-label={showRoomLabels ? 'Ocultar nombres de habitaciones' : 'Mostrar nombres de habitaciones'} aria-pressed={showRoomLabels} onClick={() => setShowRoomLabels((current) => !current)}>{showRoomLabels ? 'Nombres: visibles' : 'Nombres: ocultos'}</button>
              </div>
              <button className="presentation-exit" type="button" aria-label="Salir de vista limpia" onClick={exitPresentationMode}>Salir de vista limpia</button>
            </>}
          </div>
        </section>
        {rightPanelOpen && !isPresenting ? selectedWall ? (
          <aside className="detail-sidebar">
            <button className="panel-collapse" type="button" aria-label="Contraer panel de detalles" onClick={() => setRightPanelOpen(false)}>›</button>
            <div className="eyebrow">RESUMEN</div>
            <h2>Muro seleccionado</h2>
            <WallDetailPanel
              wall={selectedWall}
              rooms={floorPlan.rooms}
              color={getWallColor(selectedWall, floorPlan.rooms)}
              onColorChange={(color) => {
                updateWallColor(selectedWall.id, color)
              }}
              onToggleLock={() => {
                toggleWallLock(selectedWall.id)
              }}
            />
          </aside>
        ) : selectedRoom ? (
          <aside className="detail-sidebar">
            <button className="panel-collapse" type="button" aria-label="Contraer panel de detalles" onClick={() => setRightPanelOpen(false)}>›</button>
            <div className="eyebrow">RESUMEN</div>
            <h2>Recinto seleccionado</h2>
            <RoomDetailPanel
              room={selectedRoom}
              surface={calculateArea(selectedRoom.outline)}
              furniture={selectedRoom.furniture}
              onRecognizeFromPhoto={() => setPhotoRoomId(selectedRoom.id)}
              onFloorColorChange={(color) => {
                updateFloorColor(selectedRoom.id, color)
              }}
              onToggleFloorLock={() => {
                toggleFloorLock(selectedRoom.id)
              }}
            />
          </aside>
        ) : <FurnitureDetailPanel item={selected} onChange={updateFurnitureInContext} onAddFurniture={handleFurnitureAddition} onCollapse={() => setRightPanelOpen(false)} /> : !isPresenting && <button className="panel-reopen panel-reopen-right" type="button" aria-label="Expandir panel de detalles" onClick={() => setRightPanelOpen(true)}>‹</button>}
      </section>
      {!isPresenting && guideOpen && <QuickGuideModal editor="3d" onClose={() => setGuideOpen(false)} />}
      {shareOpen && currentProjectId && (
        <ShareModal
          projectId={currentProjectId}
          projectName={floorPlan.name}
          onClose={() => setShareOpen(false)}
        />
      )}
      {!isPresenting && photoRoom && photoRoomId && (
        <FurnitureFromPhotoModal
          roomId={photoRoomId}
          roomBounds={getBounds(photoRoom.outline)}
          onAddFurniture={handleFurnitureAddition}
          onClose={() => setPhotoRoomId(null)}
        />
      )}
    </main>
  )
}
