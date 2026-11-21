import { useCallback, useState } from 'react'
import {
  filterOverlappingDetections,
  getCocoMinimumConfidence,
  getPhotoFurnitureCategory,
  type PhotoFurnitureCategory,
} from '@floorplan/shared'

export type FurnitureDetectionCategory = PhotoFurnitureCategory

export interface DetectedFurniture {
  id: string
  cocoClass: string
  categoria: FurnitureDetectionCategory
  confianza: number
  recorteDataURL: string
  colorPromedio: string
  bbox: [number, number, number, number]
  centroNormalizado: [number, number]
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
}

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
      const tf = await import('@tensorflow/tfjs')
      const cocoSsd = await import('@tensorflow-models/coco-ssd')
      await tf.ready()
      const model = await cocoSsd.load()
      const image = await loadImage(blobUrl)

      const canvas = document.createElement('canvas')
      canvas.width = image.naturalWidth || image.width
      canvas.height = image.naturalHeight || image.height
      const context = canvas.getContext('2d')
      if (!context) throw new Error('No se pudo preparar el contexto del canvas.')
      context.drawImage(image, 0, 0, canvas.width, canvas.height)

      const predictions = await model.detect(image)
      const detections = predictions.flatMap((prediction): DetectedFurniture[] => {
        const categoria = getPhotoFurnitureCategory(prediction.class)
        if (!categoria || prediction.score < getCocoMinimumConfidence(prediction.class)) return []

        const [x, y, width, height] = prediction.bbox
        const cropCanvas = document.createElement('canvas')
        cropCanvas.width = Math.max(1, Math.round(width))
        cropCanvas.height = Math.max(1, Math.round(height))
        const cropContext = cropCanvas.getContext('2d')
        if (!cropContext) throw new Error('No se pudo preparar el recorte de un mueble detectado.')

        cropContext.drawImage(canvas, x, y, width, height, 0, 0, cropCanvas.width, cropCanvas.height)
        const cropData = cropContext.getImageData(0, 0, cropCanvas.width, cropCanvas.height).data
        const normalize = (value: number, size: number) => (
          size > 0 ? Math.min(1, Math.max(0, value / size)) : 0.5
        )

        return [{
          id: crypto.randomUUID(),
          cocoClass: prediction.class,
          categoria,
          confianza: prediction.score,
          recorteDataURL: cropCanvas.toDataURL('image/jpeg', 0.8),
          colorPromedio: getAverageColor(cropData, cropCanvas.width, cropCanvas.height),
          bbox: prediction.bbox,
          centroNormalizado: [
            normalize(x + width / 2, canvas.width),
            normalize(y + height / 2, canvas.height),
          ] as [number, number],
        }]
      })
      const furniture = filterOverlappingDetections(detections)

      return {
        furniture,
        wallColor: extractColorFromRegion(context, canvas.width, canvas.height, wallRegion),
        floorColor: extractColorFromRegion(context, canvas.width, canvas.height, floorRegion),
      }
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
