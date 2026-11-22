import { useCallback, useState } from 'react'
import {
  COUNTERTOP_CATEGORIES,
  filterOverlappingDetections,
  getCocoMinimumConfidence,
  getPhotoFurnitureCategory,
  WALL_MOUNTED_CATEGORIES,
  type PhotoFurnitureCategory,
  type PhotoFurnitureDepth,
  type PhotoFurnitureLevel,
  type PhotoFurnitureWall,
} from '@floorplan/shared'
import { analyzePhotoWithApi } from '../../lib/api/photoAnalysisApi'

export type FurnitureDetectionCategory = PhotoFurnitureCategory
export type PhotoAnalysisSource = 'gemini' | 'coco'

export interface DetectedFurniture {
  id: string
  label: string
  source: PhotoAnalysisSource
  categoria: FurnitureDetectionCategory
  confianza: number
  recorteDataURL: string
  colorPromedio: string
  bbox: [number, number, number, number]
  centroNormalizado: [number, number]
  nivel: PhotoFurnitureLevel
  profundidad: PhotoFurnitureDepth
  pared: PhotoFurnitureWall
}

export interface RegionPoint {
  x: number
  y: number
}

export interface ColorRegion {
  points: RegionPoint[]
  radius: number
}

export interface ImageAnalysis {
  furniture: DetectedFurniture[]
  wallColor: string | null
  floorColor: string | null
  source: PhotoAnalysisSource
  notice: string | null
  model?: string
  notes?: string | null
}

interface BoxDetection {
  label: string
  categoria: FurnitureDetectionCategory
  confianza: number
  bbox: [number, number, number, number]
  normalized: boolean
  nivel?: PhotoFurnitureLevel
  profundidad?: PhotoFurnitureDepth
  pared?: PhotoFurnitureWall
}

function inferNivel(categoria: FurnitureDetectionCategory): PhotoFurnitureLevel {
  if (WALL_MOUNTED_CATEGORIES.has(categoria)) return 'pared'
  if (COUNTERTOP_CATEGORIES.has(categoria)) return 'encimera'
  return 'suelo'
}

function inferProfundidad(
  nivel: PhotoFurnitureLevel,
  centroNormalizado: [number, number],
): PhotoFurnitureDepth {
  if (nivel !== 'suelo') return 'fondo'
  return centroNormalizado[1] > 0.62 ? 'primero' : 'fondo'
}

const MAX_ANALYSIS_IMAGE_SIZE = 1280

function getAverageColor(data: Uint8ClampedArray, width: number, height: number) {
  let red = 0
  let green = 0
  let blue = 0
  let count = 0
  const step = Math.max(1, Math.floor(Math.sqrt((width * height) / 1600)))

  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const offset = (y * width + x) * 4
      red += data[offset]
      green += data[offset + 1]
      blue += data[offset + 2]
      count += 1
    }
  }

  if (count === 0) return 'rgb(180, 180, 180)'

  return `rgb(${Math.round(red / count)}, ${Math.round(green / count)}, ${Math.round(blue / count)})`
}

function extractColorFromRegion(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  region: ColorRegion,
) {
  if (region.points.length === 0) return null

  let red = 0
  let green = 0
  let blue = 0
  let pointCount = 0
  const radius = Math.max(1, Math.min(region.radius, 0.1) * Math.min(width, height))
  const step = Math.max(1, Math.ceil(radius / 18))

  for (const point of region.points) {
    const centerX = Math.round(point.x * width)
    const centerY = Math.round(point.y * height)
    const left = Math.max(0, Math.floor(centerX - radius))
    const top = Math.max(0, Math.floor(centerY - radius))
    const right = Math.min(width, Math.ceil(centerX + radius + 1))
    const bottom = Math.min(height, Math.ceil(centerY + radius + 1))
    const regionData = context.getImageData(left, top, right - left, bottom - top)
    let pointRed = 0
    let pointGreen = 0
    let pointBlue = 0
    let pixels = 0

    for (let y = top; y < bottom; y += step) {
      for (let x = left; x < right; x += step) {
        const dx = x - centerX
        const dy = y - centerY
        if (dx * dx + dy * dy > radius * radius) continue
        const offset = ((y - top) * regionData.width + (x - left)) * 4
        pointRed += regionData.data[offset]
        pointGreen += regionData.data[offset + 1]
        pointBlue += regionData.data[offset + 2]
        pixels += 1
      }
    }

    if (pixels > 0) {
      red += pointRed / pixels
      green += pointGreen / pixels
      blue += pointBlue / pixels
      pointCount += 1
    }
  }

  if (pointCount === 0) throw new Error('No se pudieron muestrear los puntos marcados en la imagen.')
  return `rgb(${Math.round(red / pointCount)}, ${Math.round(green / pointCount)}, ${Math.round(blue / pointCount)})`
}

function loadImage(blobUrl: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.decoding = 'async'
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('No se pudo cargar la imagen para analizarla.'))
    image.src = blobUrl
  })
}

function createAnalysisBase64(image: HTMLImageElement): string {
  const originalWidth = image.naturalWidth || image.width
  const originalHeight = image.naturalHeight || image.height
  const scale = Math.min(1, MAX_ANALYSIS_IMAGE_SIZE / Math.max(originalWidth, originalHeight))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(originalWidth * scale))
  canvas.height = Math.max(1, Math.round(originalHeight * scale))
  const context = canvas.getContext('2d')
  if (!context) throw new Error('No se pudo preparar la imagen para el análisis.')
  context.drawImage(image, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', 0.8).split(',')[1] ?? ''
}

function buildDetections(
  canvas: HTMLCanvasElement,
  context: CanvasRenderingContext2D,
  boxes: BoxDetection[],
  source: PhotoAnalysisSource,
): DetectedFurniture[] {
  return boxes.flatMap((box): DetectedFurniture[] => {
    const [rawX, rawY, rawWidth, rawHeight] = box.bbox
    const left = box.normalized ? rawX * canvas.width : rawX
    const top = box.normalized ? rawY * canvas.height : rawY
    const width = box.normalized ? rawWidth * canvas.width : rawWidth
    const height = box.normalized ? rawHeight * canvas.height : rawHeight
    const x = Math.min(canvas.width - 1, Math.max(0, Math.round(left)))
    const y = Math.min(canvas.height - 1, Math.max(0, Math.round(top)))
    const cropWidth = Math.max(1, Math.min(canvas.width - x, Math.round(width)))
    const cropHeight = Math.max(1, Math.min(canvas.height - y, Math.round(height)))

    const cropCanvas = document.createElement('canvas')
    cropCanvas.width = cropWidth
    cropCanvas.height = cropHeight
    const cropContext = cropCanvas.getContext('2d')
    if (!cropContext) throw new Error('No se pudo preparar el recorte de un mueble detectado.')

    cropContext.drawImage(canvas, x, y, cropWidth, cropHeight, 0, 0, cropWidth, cropHeight)
    const cropData = cropContext.getImageData(0, 0, cropWidth, cropHeight).data
    const normalize = (value: number, size: number) => (
      size > 0 ? Math.min(1, Math.max(0, value / size)) : 0.5
    )

    const centroNormalizado: [number, number] = [
      normalize(x + cropWidth / 2, canvas.width),
      normalize(y + cropHeight / 2, canvas.height),
    ]
    const nivel = box.nivel ?? inferNivel(box.categoria)

    return [{
      id: crypto.randomUUID(),
      label: box.label,
      source,
      categoria: box.categoria,
      confianza: box.confianza,
      recorteDataURL: cropCanvas.toDataURL('image/jpeg', 0.8),
      colorPromedio: getAverageColor(cropData, cropWidth, cropHeight),
      bbox: [x, y, cropWidth, cropHeight],
      centroNormalizado,
      nivel,
      profundidad: box.profundidad ?? inferProfundidad(nivel, centroNormalizado),
      pared: box.pared ?? 'fondo',
    }]
  })
}

async function analyzeWithCoco(
  image: HTMLImageElement,
  canvas: HTMLCanvasElement,
  context: CanvasRenderingContext2D,
): Promise<DetectedFurniture[]> {
  const tf = await import('@tensorflow/tfjs')
  const cocoSsd = await import('@tensorflow-models/coco-ssd')
  await tf.ready()
  const model = await cocoSsd.load()
  const predictions = await model.detect(image)

  const boxes: BoxDetection[] = predictions.flatMap((prediction) => {
    const categoria = getPhotoFurnitureCategory(prediction.class)
    if (!categoria || prediction.score < getCocoMinimumConfidence(prediction.class)) return []
    return [{
      label: prediction.class,
      categoria,
      confianza: prediction.score,
      bbox: prediction.bbox,
      normalized: false,
    }]
  })

  return filterOverlappingDetections(buildDetections(canvas, context, boxes, 'coco'))
}

export function usePhotoFurnitureDetection() {
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const analyzeImage = useCallback(async (
    file: File,
    wallRegion: ColorRegion,
    floorRegion: ColorRegion,
  ): Promise<ImageAnalysis | null> => {
    setIsProcessing(true)
    setError(null)
    const blobUrl = URL.createObjectURL(file)

    try {
      const image = await loadImage(blobUrl)
      const canvas = document.createElement('canvas')
      canvas.width = image.naturalWidth || image.width
      canvas.height = image.naturalHeight || image.height
      const context = canvas.getContext('2d')
      if (!context) throw new Error('No se pudo preparar el contexto del canvas.')
      context.drawImage(image, 0, 0, canvas.width, canvas.height)

      const wallColor = extractColorFromRegion(context, canvas.width, canvas.height, wallRegion)
      const floorColor = extractColorFromRegion(context, canvas.width, canvas.height, floorRegion)

      if (import.meta.env.VITE_AUTH_MODE !== 'test') {
        try {
          const result = await analyzePhotoWithApi({
            imageBase64: createAnalysisBase64(image),
            mimeType: 'image/jpeg',
          })
          const furniture = filterOverlappingDetections(buildDetections(
            canvas,
            context,
            result.objects.map((object) => ({
              label: object.label,
              categoria: object.categoria,
              confianza: object.confianza,
              bbox: object.bbox,
              normalized: true,
              nivel: object.nivel,
              profundidad: object.profundidad,
              pared: object.pared,
            })),
            'gemini',
          ))

          return {
            furniture,
            wallColor: wallColor ?? result.wallColor,
            floorColor: floorColor ?? result.floorColor,
            source: 'gemini',
            notice: null,
            model: result.model,
            notes: result.notes,
          }
        } catch (analysisError) {
          console.warn('Análisis avanzado no disponible; se usa el detector local.', analysisError)
        }
      }

      const furniture = await analyzeWithCoco(image, canvas, context)
      const notice = import.meta.env.VITE_AUTH_MODE === 'test'
        ? 'Modo de prueba local: se usó el detector integrado. El análisis avanzado necesita sesión y clave de API.'
        : 'El análisis avanzado no está disponible ahora. Se usó el detector integrado; revisa bien las detecciones.'

      return { furniture, wallColor, floorColor, source: 'coco', notice }
    } catch (error) {
      console.error('Error al analizar los muebles y colores de la foto:', error)
      setError('No se pudo analizar la imagen. Asegúrate de usar una foto válida e inténtalo nuevamente.')
      return null
    } finally {
      URL.revokeObjectURL(blobUrl)
      setIsProcessing(false)
    }
  }, [])

  return { analyzeImage, isProcessing, error }
}
