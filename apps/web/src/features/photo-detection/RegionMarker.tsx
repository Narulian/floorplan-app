import { useEffect, useState, type MouseEvent } from 'react'
import type { ColorRegion, RegionPoint } from './usePhotoFurnitureDetection'

interface RegionMarkerProps {
  imageUrl: string
  disabled?: boolean
  onConfirm: (wallRegion: ColorRegion, floorRegion: ColorRegion) => void
  onBack: () => void
}

type MarkingMode = 'wall' | 'floor'

export function RegionMarker({ imageUrl, disabled = false, onConfirm, onBack }: RegionMarkerProps) {
  const [mode, setMode] = useState<MarkingMode>('wall')
  const [wallPoints, setWallPoints] = useState<RegionPoint[]>([])
  const [floorPoints, setFloorPoints] = useState<RegionPoint[]>([])
  const [notice, setNotice] = useState('')

  useEffect(() => {
    if (!notice) return
    const timeout = window.setTimeout(() => setNotice(''), 1800)
    return () => window.clearTimeout(timeout)
  }, [notice])

  const handleImageClick = (event: MouseEvent<HTMLImageElement>) => {
    if (disabled) return
    const bounds = event.currentTarget.getBoundingClientRect()
    if (bounds.width === 0 || bounds.height === 0) return

    const point = {
      x: Math.min(1, Math.max(0, (event.clientX - bounds.left) / bounds.width)),
      y: Math.min(1, Math.max(0, (event.clientY - bounds.top) / bounds.height)),
    }

    const activeCount = mode === 'wall' ? wallPoints.length : floorPoints.length
    const nextMode = mode === 'wall' ? 'floor' : 'wall'
    const nextCount = mode === 'wall' ? floorPoints.length : wallPoints.length
    if (activeCount === 3) {
      if (nextCount === 3) {
        setNotice('Máximo 3 puntos por superficie.')
        return
      }
      setMode(nextMode)
      if (nextMode === 'wall') setWallPoints((current) => [...current, point])
      else setFloorPoints((current) => [...current, point])
      return
    }

    if (mode === 'wall') setWallPoints((current) => [...current, point])
    else setFloorPoints((current) => [...current, point])
    if (activeCount === 2 && nextCount < 3) setMode(nextMode)
  }

  const handleConfirm = () => {
    onConfirm(
      { points: wallPoints, radius: 0.025 },
      { points: floorPoints, radius: 0.025 },
    )
  }

  return (
    <section className="region-marker" aria-labelledby="region-marker-title">
      <div className="region-marker-heading">
        <h3 id="region-marker-title">Marca paredes y suelo</h3>
        <p>Marca de uno a tres puntos por superficie. Puedes aplicar un solo objetivo.</p>
      </div>

      <div className="region-marker-counts" aria-live="polite">Pared {wallPoints.length}/3 · Piso {floorPoints.length}/3</div>

      <div className="region-marker-modes" aria-label="Superficie a marcar">
        <button
          type="button"
          className={`region-marker-mode wall-mode${mode === 'wall' ? ' active' : ''}`}
          aria-pressed={mode === 'wall'}
          disabled={disabled}
          onClick={() => setMode('wall')}
        >Pared</button>
        <button
          type="button"
          className={`region-marker-mode floor-mode${mode === 'floor' ? ' active' : ''}`}
          aria-pressed={mode === 'floor'}
          disabled={disabled}
          onClick={() => setMode('floor')}
        >Piso</button>
      </div>

      <div className={`region-marker-image-wrap ${mode}-marking`}>
        <img
          src={imageUrl}
          alt="Foto de la habitación. Haz clic para marcar puntos de la superficie seleccionada."
          aria-disabled={disabled}
          onClick={handleImageClick}
        />
        <svg className="region-marker-points" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {wallPoints.map((point, index) => (
            <g key={`wall-${index}`}>
              <circle cx={point.x * 100} cy={point.y * 100} r="1.8" className="wall-point" />
              <text x={point.x * 100} y={point.y * 100} className="point-number">{index + 1}</text>
            </g>
          ))}
          {floorPoints.map((point, index) => (
            <g key={`floor-${index}`}>
              <circle cx={point.x * 100} cy={point.y * 100} r="1.8" className="floor-point" />
              <text x={point.x * 100} y={point.y * 100} className="point-number">{index + 1}</text>
            </g>
          ))}
        </svg>
      </div>

      <div className="region-marker-footer">
        <div className="region-marker-actions">
          <button
            type="button"
            className="ghost-button"
            disabled={disabled || (mode === 'wall' ? wallPoints.length === 0 : floorPoints.length === 0)}
            onClick={() => mode === 'wall'
              ? setWallPoints((current) => current.slice(0, -1))
              : setFloorPoints((current) => current.slice(0, -1))}
          >
            Deshacer último punto
          </button>
          <button
            type="button"
            className="ghost-button"
            disabled={disabled || (wallPoints.length === 0 && floorPoints.length === 0)}
            onClick={() => {
              setWallPoints([])
              setFloorPoints([])
            }}
          >Borrar todos</button>
          <button type="button" className="button button-secondary" disabled={disabled} onClick={onBack}>Volver</button>
        </div>
        <button
          type="button"
          className="button button-primary"
          disabled={disabled || (wallPoints.length === 0 && floorPoints.length === 0)}
          onClick={handleConfirm}
        >
          Analizar colores y muebles
        </button>
      </div>
      {notice && <div className="region-marker-notice" role="status">{notice}</div>}
    </section>
  )
}
