import {
  buildPhotoAnalysisPayload,
  extractPhotoAnalysisText,
  normalizePhotoAnalysis,
  PHOTO_ANALYSIS_MODEL,
  type PhotoAnalysisRequest,
  type PhotoAnalysisResult,
} from '@floorplan/shared'
import { HttpError } from '../lib/errors.js'

const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models'
const MODEL_PATTERN = /^[a-z0-9][a-z0-9.-]*$/
const REQUEST_TIMEOUT_MS = 60_000

/** Permite desactivar el análisis avanzado sin borrar el código ni la clave configurada. */
function isPhotoAnalysisEnabled(): boolean {
  const raw = process.env.PHOTO_ANALYSIS_ENABLED?.trim().toLowerCase()
  if (!raw) return true
  return raw === '1' || raw === 'true' || raw === 'si' || raw === 'sí'
}

function readConfig() {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    throw new HttpError(503, 'El análisis avanzado de fotos no está configurado')
  }

  const model = process.env.GEMINI_MODEL?.trim() || PHOTO_ANALYSIS_MODEL
  if (!MODEL_PATTERN.test(model)) {
    throw new HttpError(500, 'El modelo de IA configurado no es válido')
  }

  return { apiKey, model }
}

/** Envía la foto a Gemini y devuelve solo datos validados del catálogo de la app. */
export async function analyzePhoto(request: PhotoAnalysisRequest): Promise<PhotoAnalysisResult> {
  if (!isPhotoAnalysisEnabled()) {
    throw new HttpError(503, 'El análisis avanzado de fotos está desactivado')
  }

  const { apiKey, model } = readConfig()
  const url = `${GEMINI_API_URL}/${model}:generateContent`

  let response: Response
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        // La clave va en una cabecera para que nunca aparezca en logs de URL.
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify(buildPhotoAnalysisPayload(request)),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    })
  } catch {
    throw new HttpError(502, 'No se pudo conectar con el proveedor de IA')
  }

  if (!response.ok) {
    throw new HttpError(502, 'El proveedor de IA no pudo analizar la imagen')
  }

  let text: string | null
  try {
    text = extractPhotoAnalysisText(await response.json())
  } catch {
    throw new HttpError(502, 'El proveedor de IA devolvió una respuesta inesperada')
  }
  if (!text) {
    throw new HttpError(502, 'El proveedor de IA devolvió una respuesta vacía')
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new HttpError(502, 'El proveedor de IA devolvió un JSON inválido')
  }

  return normalizePhotoAnalysis(parsed, model)
}
