import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Button from '../components/Button'
import { useProject } from '../context/ProjectContext'
import { FurnitureFromPhotoModal } from '../features/photo-detection/FurnitureFromPhotoModal'

export default function StartScreen() {
  const [showPhotoModal, setShowPhotoModal] = useState(false)
  const navigate = useNavigate()
  const {
    floorPlan,
    initializeBlankCanvas,
    initializeEmptyRoomForScan,
    loadSampleProject,
  } = useProject()
  const hasContent = floorPlan.rooms.length > 0 || floorPlan.walls.length > 0

  const confirmReplace = () => !hasContent || window.confirm('Se perderá el plano actual. ¿Quieres continuar?')

  const startFromImage = () => {
    if (!confirmReplace()) return
    initializeEmptyRoomForScan()
    setShowPhotoModal(true)
  }

  const startBlankCanvas = () => {
    if (!confirmReplace()) return
    initializeBlankCanvas()
    navigate('/editor-2d', { state: { startDrawing: true } })
  }

  const startWithSample = () => {
    if (!confirmReplace()) return
    loadSampleProject()
    navigate('/editor-2d')
  }

  return (
    <main className="entry-page">
      <header className="entry-header">
        <Link to="/" className="brand"><span className="brand-mark">F</span><span>floorplan <b>studio</b></span></Link>
        <Link className="button button-secondary" to="/">Volver</Link>
      </header>
      <section className="start-content">
        <div className="entry-intro">
          <span className="eyebrow">TU PRÓXIMO PROYECTO</span>
          <h1>¿Cómo quieres<br /><em>empezar?</em></h1>
          <p>Elige una forma de llevar tu espacio al plano.</p>
        </div>
        <div className="start-options">
          <button className="entry-card start-option" onClick={startFromImage}>
            <span className="entry-card-icon" aria-hidden="true">▣</span>
            <span className="entry-card-copy">
              <strong>Generar a partir de una imagen</strong>
              <small>Detecta muebles en una foto y revísalos antes de agregarlos.</small>
            </span>
            <span className="entry-card-arrow" aria-hidden="true">→</span>
          </button>
          <button className="entry-card entry-card-start start-option" onClick={startBlankCanvas}>
            <span className="entry-card-icon" aria-hidden="true">⌁</span>
            <span className="entry-card-copy">
              <strong>Canvas en blanco</strong>
              <small>Dibuja los muros y crea tu habitación desde cero.</small>
            </span>
            <span className="entry-card-arrow" aria-hidden="true">→</span>
          </button>
        </div>
        <Button className="demo-link" onClick={startWithSample}>Cargar plano de ejemplo (demo)</Button>
      </section>
      {showPhotoModal && (
        <FurnitureFromPhotoModal
          roomId="room-scan-01"
          roomBounds={{ minX: 0, minY: 0, maxX: 5, maxY: 5 }}
          onClose={() => setShowPhotoModal(false)}
          onComplete={() => navigate('/editor-3d')}
        />
      )}
    </main>
  )
}
