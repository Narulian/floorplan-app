import type { PhotoAnalysisRequest, PhotoAnalysisResult } from '@floorplan/shared'
import { apiRequest } from './httpClient'

function isPhotoAnalysisResult(value: unknown): value is PhotoAnalysisResult {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Record<string, unknown>
  if (candidate.provider !== 'gemini' || typeof candidate.model !== 'string') return false
  if (!Array.isArray(candidate.objects)) return false

  return candidate.objects.every((entry) => {
    if (!entry || typeof entry !== 'object') return false
    const object = entry as Record<string, unknown>
    return typeof object.label === 'string'
      && typeof object.categoria === 'string'
      && typeof object.confianza === 'number'
      && Array.isArray(object.bbox)
      && object.bbox.length === 4
      && object.bbox.every((number) => typeof number === 'number')
  })
}

export function analyzePhotoWithApi(request: PhotoAnalysisRequest): Promise<PhotoAnalysisResult> {
  return apiRequest('/api/v1/photo-analysis', isPhotoAnalysisResult, {
    method: 'POST',
    body: request,
    timeoutMs: 70_000,
  })
}
