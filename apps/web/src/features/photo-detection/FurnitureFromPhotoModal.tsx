import { useEffect, useMemo, useState, type ChangeEvent } from 'react'
import { getBounds, type FurnitureItem } from '@floorplan/shared'
import Button from '../../components/Button'
import { useProject } from '../../context/ProjectContext'
import { usePhotoFurnitureDetection, type ColorRegion, type DetectedFurniture, type FurnitureDetectionCategory, type ImageAnalysis } from './usePhotoFurnitureDetection'
import { RegionMarker } from './RegionMarker'

interface FurnitureFromPhotoModalProps {
  roomId: string
  roomBounds: ReturnType<typeof getBounds>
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
  onClose,
  onComplete,
}: FurnitureFromPhotoModalProps) {
  const { addFurniture, floorPlan, updateRoomColors } = useProject()
  const { analyzeImage, isProcessing, error } = usePhotoFurnitureDetection()
  const [step, setStep] = useState<'upload' | 'mark' | 'review'>('upload')
  const [sourceFile, setSourceFile] = useState<File | null>(null)
  const [sourcePreview, setSourcePreview] = useState<string | null>(null)
  const [detectedItems, setDetectedItems] = useState<DetectedFurniture[]>([])
  const [analysis, setAnalysis] = useState<ImageAnalysis | null>(null)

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
  const floorBounds = useMemo(() => getBounds(floorPlan.rooms.flatMap((room) => room.outline)), [floorPlan.rooms])
  const floorCenterX = floorBounds ? (floorBounds.minX + floorBounds.maxX) / 2 : 0
  const floorCenterY = floorBounds ? (floorBounds.minY + floorBounds.maxY) / 2 : 0

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!file) return

    setSourceFile(file)
    setDetectedItems([])
    setAnalysis(null)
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
  }

  const removeItem = (itemId: string) => {
    setDetectedItems((current) => current.filter((item) => item.id !== itemId))
  }

  const handleConfirm = () => {
    if (!analysis) return
    updateRoomColors(roomId, {
      wallColor: analysis.wallColor,
      floorColor: analysis.floorColor,
    })

    const itemsPerRow = Math.max(1, Math.ceil(Math.sqrt(detectedItems.length)))
    const spanX = safeRoomBounds.maxX - safeRoomBounds.minX
    const spanZ = safeRoomBounds.maxY - safeRoomBounds.minY
    const stepX = spanX / (itemsPerRow + 1)
    const stepZ = spanZ / (itemsPerRow + 1)

    detectedItems.forEach((item, index) => {
      const row = Math.floor(index / itemsPerRow)
      const col = index % itemsPerRow
      const x = safeRoomBounds.minX + stepX * (col + 1) - floorCenterX
      const z = safeRoomBounds.minY + stepZ * (row + 1) - floorCenterY
      const size = getFurnitureSize(item.categoria)
      const itemName = `${CATEGORY_LABELS[item.categoria]} ${index + 1}`

      addFurniture(roomId, {
        id: item.id,
        name: itemName,
        category: item.categoria,
        position: [x, size[1] / 2, z],
        size,
        color: item.colorPromedio,
        note: `Detectado por IA (${Math.round(item.confianza * 100)}% de confianza)`,
        photo: item.recorteDataURL,
        locked: false,
      } satisfies FurnitureItem)
    })

    onComplete?.()
    onClose()
  }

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
                  <span className="photo-detection-swatch" style={{ backgroundColor: analysis.wallColor }} />
                  <span>Paredes</span>
                  <code>{analysis.wallColor}</code>
                </div>
                <div className="photo-detection-color">
                  <span className="photo-detection-swatch" style={{ backgroundColor: analysis.floorColor }} />
                  <span>Suelo</span>
                  <code>{analysis.floorColor}</code>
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
            </div>

            <div className="photo-detection-actions">
              <Button variant="secondary" onClick={() => setStep('mark')}>Volver a marcar</Button>
              <Button variant="primary" onClick={handleConfirm}>Aplicar colores y muebles</Button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
