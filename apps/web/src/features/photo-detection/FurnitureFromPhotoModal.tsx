import { useEffect, useMemo, useState, type ChangeEvent } from 'react'
import { getBounds, type FurnitureItem, type Point2D, type Room } from '@floorplan/shared'
import Button from '../../components/Button'
import { useProject } from '../../context/ProjectContext'
import { usePhotoFurnitureDetection, type ColorRegion, type DetectedFurniture, type FurnitureDetectionCategory, type ImageAnalysis } from './usePhotoFurnitureDetection'
import { RegionMarker } from './RegionMarker'

interface FurnitureFromPhotoModalProps {
  roomId: string
  roomBounds: ReturnType<typeof getBounds>
  onAddFurniture: (roomId: string, furniture: FurnitureItem, source: 'manual' | 'photo') => void
  onClose: () => void
  onComplete?: () => void
}

const CATEGORY_LABELS: Record<FurnitureDetectionCategory, string> = {
  silla: 'Silla',
  sofa: 'Sofá',
  cama: 'Cama',
  mesa: 'Mesa',
  tv: 'TV',
  otro: 'Otro',
}

interface FurniturePlacement {
  position: [number, number, number]
  size: [number, number, number]
}

function isInsideOutline(point: Point2D, outline: Point2D[]) {
  let inside = false
  for (let index = 0, previous = outline.length - 1; index < outline.length; previous = index, index += 1) {
    const start = outline[previous]
    const end = outline[index]
    if ((start.y > point.y) !== (end.y > point.y)
      && point.x < ((end.x - start.x) * (point.y - start.y)) / (end.y - start.y) + start.x) {
      inside = !inside
    }
  }
  return inside
}

function footprintFits(x: number, z: number, size: [number, number, number], room: Room, occupied: FurniturePlacement[]) {
  const halfWidth = size[0] / 2
  const halfDepth = size[2] / 2
  const samples = Math.max(2, Math.ceil(Math.max(size[0], size[2]) / 0.2))
  for (let index = 0; index <= samples; index += 1) {
    const ratio = index / samples
    const offsetX = -halfWidth + size[0] * ratio
    const offsetZ = -halfDepth + size[2] * ratio
    if (!isInsideOutline({ x: x + offsetX, y: z - halfDepth }, room.outline)
      || !isInsideOutline({ x: x + offsetX, y: z + halfDepth }, room.outline)
      || !isInsideOutline({ x: x - halfWidth, y: z + offsetZ }, room.outline)
      || !isInsideOutline({ x: x + halfWidth, y: z + offsetZ }, room.outline)) return false
  }

  return !occupied.some((other) => (
    Math.abs(x - other.position[0]) < (size[0] + other.size[0]) / 2
    && Math.abs(z - other.position[2]) < (size[2] + other.size[2]) / 2
  ))
}

function findFurniturePlacements(room: Room, bounds: NonNullable<ReturnType<typeof getBounds>>, items: DetectedFurniture[]) {
  const occupied: FurniturePlacement[] = room.furniture.map((item) => ({
    position: item.position,
    size: item.size,
  }))
  const placements = new Map<string, FurniturePlacement>()
  const orderedItems = items
    .map((item) => ({ item, size: getFurnitureSize(item.categoria) }))
    .sort((left, right) => right.size[0] * right.size[2] - left.size[0] * left.size[2])

  for (const { item, size } of orderedItems) {
    let placement: FurniturePlacement | null = null
    for (let x = bounds.minX + size[0] / 2; x <= bounds.maxX - size[0] / 2 && !placement; x += 0.2) {
      for (let z = bounds.minY + size[2] / 2; z <= bounds.maxY - size[2] / 2; z += 0.2) {
        if (!footprintFits(x, z, size, room, occupied)) continue
        placement = { position: [x, size[1] / 2, z], size }
        break
      }
    }
    if (!placement) return null
    placements.set(item.id, placement)
    occupied.push(placement)
  }

  return placements
}

function getFurnitureSize(category: FurnitureDetectionCategory): [number, number, number] {
  switch (category) {
    case 'silla':
      return [0.5, 0.9, 0.5]
    case 'sofa':
      return [1.8, 0.8, 0.7]
    case 'cama':
      return [1.9, 0.45, 1.4]
    case 'mesa':
      return [1.1, 0.75, 0.8]
    case 'tv':
      return [1.2, 0.4, 0.4]
    default:
      return [0.9, 0.8, 0.9]
  }
}

export function FurnitureFromPhotoModal({
  roomId,
  roomBounds,
  onAddFurniture,
  onClose,
  onComplete,
}: FurnitureFromPhotoModalProps) {
  const { floorPlan, updateRoomColors } = useProject()
  const { analyzeImage, isProcessing, error } = usePhotoFurnitureDetection()
  const [step, setStep] = useState<'upload' | 'mark' | 'review'>('upload')
  const [sourceFile, setSourceFile] = useState<File | null>(null)
  const [sourcePreview, setSourcePreview] = useState<string | null>(null)
  const [detectedItems, setDetectedItems] = useState<DetectedFurniture[]>([])
  const [analysis, setAnalysis] = useState<ImageAnalysis | null>(null)
  const [placementError, setPlacementError] = useState(false)

  useEffect(() => {
    if (!sourceFile) {
      setSourcePreview(null)
      return
    }

    const previewUrl = URL.createObjectURL(sourceFile)
    setSourcePreview(previewUrl)
    return () => URL.revokeObjectURL(previewUrl)
  }, [sourceFile])

  const safeRoomBounds = useMemo(() => roomBounds ?? {
    minX: 0,
    minY: 0,
    maxX: 1,
    maxY: 1,
  }, [roomBounds])

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!file) return

    setSourceFile(file)
    setDetectedItems([])
    setAnalysis(null)
    setPlacementError(false)
    setStep('mark')
  }

  const handleRegionConfirm = async (wallRegion: ColorRegion, floorRegion: ColorRegion) => {
    if (!sourceFile) return
    const result = await analyzeImage(sourceFile, wallRegion, floorRegion)
    if (!result) return

    setAnalysis(result)
    setDetectedItems(result.furniture)
    setStep('review')
  }

  const updateCategory = (itemId: string, category: FurnitureDetectionCategory) => {
    setDetectedItems((current) => current.map((item) => (
      item.id === itemId ? { ...item, categoria: category } : item
    )))
    setPlacementError(false)
  }

  const removeItem = (itemId: string) => {
    setDetectedItems((current) => current.filter((item) => item.id !== itemId))
    setPlacementError(false)
  }

  const applyColors = () => {
    if (!analysis) return
    updateRoomColors(roomId, {
      ...(analysis.wallColor ? { wallColor: analysis.wallColor } : {}),
      ...(analysis.floorColor ? { floorColor: analysis.floorColor } : {}),
    })
  }

  const handleConfirm = () => {
    if (!analysis) return
    const room = floorPlan.rooms.find((candidate) => candidate.id === roomId)
    const placements = room && detectedItems.length > 0
      ? findFurniturePlacements(room, safeRoomBounds, detectedItems)
      : new Map<string, FurniturePlacement>()
    if (detectedItems.length > 0 && !placements) {
      setPlacementError(true)
      return
    }

    applyColors()

    detectedItems.forEach((item, index) => {
      const placement = placements?.get(item.id)
      if (!placement) return
      const itemName = `${CATEGORY_LABELS[item.categoria]} ${index + 1}`

      onAddFurniture(roomId, {
        id: item.id,
        name: itemName,
        category: item.categoria,
        position: placement.position,
        size: placement.size,
        color: item.colorPromedio,
        note: `Detectado por IA (${Math.round(item.confianza * 100)}% de confianza)`,
        photo: item.recorteDataURL,
        locked: false,
      } satisfies FurnitureItem, 'photo')
    })

    onComplete?.()
    onClose()
  }

  const handleColorsOnly = () => {
    applyColors()
    onComplete?.()
    onClose()
  }

  const room = floorPlan.rooms.find((candidate) => candidate.id === roomId)

  return (
    <div className="photo-detection-overlay">
      <div className="photo-detection-modal" role="dialog" aria-modal="true" aria-labelledby="photo-detection-title">
        <div className="photo-detection-header">
          <div>
            <div className="eyebrow">INTELIGENCIA ARTIFICIAL</div>
            <h3 id="photo-detection-title">
              {step === 'upload' ? 'Escanear habitación desde foto' : step === 'mark' ? 'Marcar colores de la habitación' : 'Revisar detecciones'}
            </h3>
          </div>
          <button type="button" className="close-button" aria-label="Cerrar modal" onClick={onClose}>×</button>
        </div>

        {step === 'upload' && (
          <>
            <div className="photo-detection-content">
              <p className="photo-detection-intro">
                Elige una foto. Después marcarás algunos puntos de paredes y suelo para estimar sus colores.
              </p>
              <label className="photo-detection-upload" htmlFor="photo-furniture-input">
                <span>＋</span>
                <small>Subir una foto del ambiente</small>
              </label>
              <input
                id="photo-furniture-input"
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="visually-hidden"
              />
              {error && <div className="photo-detection-error" role="alert">{error}</div>}
            </div>
            <div className="photo-detection-actions">
              <Button variant="secondary" onClick={onClose}>Cancelar</Button>
            </div>
          </>
        )}

        {step === 'mark' && sourcePreview && (
          <div className="photo-detection-content">
            <RegionMarker
              imageUrl={sourcePreview}
              disabled={isProcessing}
              onConfirm={handleRegionConfirm}
              onBack={() => setStep('upload')}
            />
            {isProcessing && <div className="photo-detection-processing" role="status">Analizando colores y muebles…</div>}
            {error && <div className="photo-detection-error" role="alert">{error}</div>}
          </div>
        )}

        {step === 'review' && analysis && (
          <>
            <div className="photo-detection-content">
              <div className="photo-detection-colors">
                <div className="photo-detection-color">
                  <span className="photo-detection-swatch" style={{ backgroundColor: analysis.wallColor ?? room?.wallColor ?? '#fff' }} />
                  <span>Paredes</span>
                  <code>{analysis.wallColor ?? 'Sin cambio'}</code>
                </div>
                <div className="photo-detection-color">
                  <span className="photo-detection-swatch" style={{ backgroundColor: analysis.floorColor ?? room?.floorColor ?? '#fff' }} />
                  <span>Suelo</span>
                  <code>{analysis.floorColor ?? 'Sin cambio'}</code>
                </div>
              </div>

              <div className="photo-detection-info" role="note">
                Las posiciones son solo un punto de partida. Podrás arrastrar los muebles a su lugar en la vista 3D.
              </div>

              {detectedItems.length === 0 ? (
                <p className="photo-detection-empty" role="status">
                  No se detectaron muebles con suficiente confianza. Puedes aplicar los colores de todas formas.
                </p>
              ) : (
                <div className="photo-detection-list">
                  {detectedItems.map((item) => (
                    <div key={item.id} className="photo-detection-item">
                      {item.recorteDataURL && <img src={item.recorteDataURL} alt={`Recorte detectado: ${item.cocoClass}`} />}
                      <div className="photo-detection-item-body">
                        <div className="photo-detection-item-header">
                          <strong>{CATEGORY_LABELS[item.categoria]}</strong>
                          <button type="button" className="ghost-button" onClick={() => removeItem(item.id)}>Quitar</button>
                        </div>
                        <div className="photo-detection-item-meta">Confianza {Math.round(item.confianza * 100)}%</div>
                        <label className="field-label" htmlFor={`category-${item.id}`}>Categoría</label>
                        <select
                          id={`category-${item.id}`}
                          value={item.categoria}
                          onChange={(event) => updateCategory(item.id, event.target.value as FurnitureDetectionCategory)}
                        >
                          {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
                            <option key={value} value={value}>{label}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {placementError && (
                <div className="photo-detection-error" role="alert">
                  No hay espacio suficiente dentro de esta habitación para colocar todos los muebles sin superponerlos. No se agregó ningún mueble; puedes quitar detecciones o aplicar solo los colores.
                </div>
              )}
            </div>

            <div className="photo-detection-actions">
              <Button variant="secondary" onClick={() => setStep('mark')}>Volver a marcar</Button>
              {placementError && <Button variant="secondary" onClick={handleColorsOnly}>Aplicar solo colores</Button>}
              <Button variant="primary" onClick={handleConfirm}>Aplicar colores y muebles</Button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
