import { useEffect, useMemo, useState, type ChangeEvent } from 'react'
import {
  getBounds,
  matchPhotoFurnitureDetections,
  PHOTO_FURNITURE_LABELS,
  WALL_MOUNTED_CATEGORIES,
  type FurnitureItem,
  type PhotoFurnitureWall,
  type FurniturePhotoUpdate,
} from '@floorplan/shared'
import Button from '../../components/Button'
import { useProject } from '../../context/ProjectContext'
import { usePhotoFurnitureDetection, type ColorRegion, type DetectedFurniture, type FurnitureDetectionCategory, type ImageAnalysis } from './usePhotoFurnitureDetection'
import { findFurniturePlacements, type FurniturePlacement } from './photoPlacement'
import { RegionMarker } from './RegionMarker'

interface FurnitureFromPhotoModalProps {
  roomId: string
  roomBounds: ReturnType<typeof getBounds>
  onApplyFurniture: (roomId: string, updates: FurniturePhotoUpdate[]) => void
  onClose: () => void
  onComplete?: () => void
}

const CATEGORY_LABELS = PHOTO_FURNITURE_LABELS
const WALL_LABELS: Record<PhotoFurnitureWall, string> = {
  fondo: 'Pared del fondo',
  izquierda: 'Pared izquierda',
  derecha: 'Pared derecha',
  frente: 'Pared frontal',
}
const WALL_OPTIONS = Object.keys(WALL_LABELS) as PhotoFurnitureWall[]

export function FurnitureFromPhotoModal({
  roomId,
  roomBounds,
  onApplyFurniture,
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

  const updateWall = (itemId: string, pared: PhotoFurnitureWall) => {
    setDetectedItems((current) => current.map((item) => (
      item.id === itemId ? { ...item, pared } : item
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
    const matches = room
      ? matchPhotoFurnitureDetections(detectedItems, room.furniture)
      : []
    const replacedIds = new Set(
      matches.map((match) => match.replaceId).filter((id): id is string => id !== undefined),
    )
    const placements = room && detectedItems.length > 0
      ? findFurniturePlacements(room, safeRoomBounds, detectedItems, replacedIds)
      : new Map<string, FurniturePlacement>()
    if (!placements) {
      setPlacementError(true)
      return
    }

    applyColors()

    const replaceIdByDetection = new Map(
      matches.map((match) => [match.detectionId, match.replaceId] as const),
    )
    const updates: FurniturePhotoUpdate[] = []
    detectedItems.forEach((item, index) => {
      const placement = placements.get(item.id)
      if (!placement) return
      const replaceId = replaceIdByDetection.get(item.id)
      const furniture: FurnitureItem = {
        id: replaceId ?? item.id,
        name: `${CATEGORY_LABELS[item.categoria]} ${index + 1}`,
        category: item.categoria,
        position: placement.position,
        size: placement.size,
        color: item.colorPromedio,
        note: `Detectado por ${item.source === 'gemini' ? 'Gemini' : 'COCO'} (${Math.round(item.confianza * 100)}% de confianza). Pared: ${WALL_LABELS[item.pared]}.`,
        rotation: placement.rotation,
        photo: item.recorteDataURL,
        locked: false,
      }
      updates.push(replaceId ? { furniture, replaceId } : { furniture })
    })

    if (updates.length > 0) onApplyFurniture(roomId, updates)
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
                Elige una foto. El análisis identifica muebles grandes y electrodomésticos; después marcarás puntos de paredes y suelo para estimar sus colores.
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
            {isProcessing && <div className="photo-detection-processing" role="status">Analizando la imagen con IA…</div>}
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
                La zona detectada guía la posición inicial, que sigue siendo aproximada. Se ignoran frascos, tazas y otros objetos pequeños. Si la categoría no corresponde, cámbiala o quita la detección. Los muebles del mismo tipo se sustituyen y los bloqueados se conservan.
              </div>

              {analysis.notice && <div className="photo-detection-error" role="status">{analysis.notice}</div>}
              {analysis.notes && !analysis.notice && <div className="photo-detection-info" role="note">{analysis.notes}</div>}

              {detectedItems.length === 0 ? (
                <p className="photo-detection-empty" role="status">
                  No se detectaron muebles con suficiente confianza. Puedes aplicar los colores de todas formas.
                </p>
              ) : (
                <div className="photo-detection-list">
                  {detectedItems.map((item) => (
                    <div key={item.id} className="photo-detection-item">
                      {item.recorteDataURL && <img src={item.recorteDataURL} alt={`Recorte detectado: ${item.label}`} />}
                      <div className="photo-detection-item-body">
                        <div className="photo-detection-item-header">
                          <strong>{CATEGORY_LABELS[item.categoria]}</strong>
                          <button type="button" className="ghost-button" onClick={() => removeItem(item.id)}>Quitar</button>
                        </div>
                        <div className="photo-detection-item-meta">
                          {item.source === 'gemini' ? 'Gemini' : 'COCO'}: {item.label} · Confianza {Math.round(item.confianza * 100)}%
                        </div>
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
                        {WALL_MOUNTED_CATEGORIES.has(item.categoria) && (
                          <>
                            <label className="field-label" htmlFor={`wall-${item.id}`}>Pared</label>
                            <select
                              id={`wall-${item.id}`}
                              value={item.pared}
                              onChange={(event) => updateWall(item.id, event.target.value as PhotoFurnitureWall)}
                            >
                              {WALL_OPTIONS.map((value) => (
                                <option key={value} value={value}>{WALL_LABELS[value]}</option>
                              ))}
                            </select>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {placementError && (
                <div className="photo-detection-error" role="alert">
                  No hay espacio suficiente dentro de esta habitación para colocar todas las detecciones sin superponerlas. No se aplicó ningún mueble; puedes quitar detecciones o aplicar solo los colores.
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
