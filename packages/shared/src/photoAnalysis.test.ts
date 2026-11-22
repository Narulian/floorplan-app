import { describe, expect, it } from 'vitest'
import {
  buildPhotoAnalysisPayload,
  extractPhotoAnalysisText,
  isPhotoAnalysisRequest,
  normalizePhotoAnalysis,
  PHOTO_ANALYSIS_MODEL,
} from './photoAnalysis'

describe('photo analysis contract', () => {
  it('validates incoming image requests', () => {
    expect(isPhotoAnalysisRequest({ imageBase64: 'AAAA', mimeType: 'image/jpeg' })).toBe(true)
    expect(isPhotoAnalysisRequest({ imageBase64: 'AAAA', mimeType: 'image/gif' })).toBe(false)
    expect(isPhotoAnalysisRequest({ imageBase64: '', mimeType: 'image/jpeg' })).toBe(false)
    expect(isPhotoAnalysisRequest({ imageBase64: 'not base64!', mimeType: 'image/jpeg' })).toBe(false)
    expect(isPhotoAnalysisRequest({ imageBase64: 123, mimeType: 'image/jpeg' })).toBe(false)
  })

  it('builds a structured Gemini payload with the image and the category enum', () => {
    const payload = buildPhotoAnalysisPayload({ imageBase64: 'QUJD', mimeType: 'image/jpeg' }) as {
      contents: Array<{ parts: Array<{ inlineData?: { data: string }; text?: string }> }>
      generationConfig: { temperature?: number; maxOutputTokens: number; responseMimeType: string; responseSchema: { properties: Record<string, { items?: { properties: Record<string, { enum?: string[] }> } }> } }
    }

    expect(payload.contents[0].parts[0].inlineData?.data).toBe('QUJD')
    expect(payload.contents[0].parts[1].text).toContain('encimera')
    expect(payload.contents[0].parts[1].text).toContain('nivel')
    expect(payload.contents[0].parts[1].text).toContain('profundidad')
    expect(payload.generationConfig.temperature).toBeUndefined()
    expect(payload.generationConfig.maxOutputTokens).toBeGreaterThanOrEqual(8192)
    expect(payload.generationConfig.responseMimeType).toBe('application/json')
    expect(payload.generationConfig.responseSchema.properties.objects.items?.properties.categoria.enum)
      .toContain('encimera')
    expect(payload.generationConfig.responseSchema.properties.objects.items?.properties.nivel.enum)
      .toEqual(['suelo', 'encimera', 'pared'])
    expect(payload.generationConfig.responseSchema.properties.objects.items?.properties.profundidad.enum)
      .toEqual(['fondo', 'media', 'primero'])
  })

  it('extracts the JSON text from a Gemini response', () => {
    expect(extractPhotoAnalysisText({ candidates: [{ content: { parts: [{ text: '{"objects":[]}' }] } }] }))
      .toBe('{"objects":[]}')
    expect(extractPhotoAnalysisText({
      candidates: [{
        content: {
          parts: [
            { text: 'Estoy pensando la respuesta', thought: true },
            { text: '{"objects":[]}' },
          ],
        },
      }],
    })).toBe('{"objects":[]}')
    expect(extractPhotoAnalysisText({ candidates: [] })).toBeNull()
    expect(extractPhotoAnalysisText(null)).toBeNull()
  })

  it('normalizes model boxes, categories and colors', () => {
    const result = normalizePhotoAnalysis({
      objects: [
        {
          label: 'microondas',
          categoria: 'microondas',
          confidence: 0.91,
          bbox: { x: 600, y: 100, width: 200, height: 180 },
          nivel: 'encimera',
          profundidad: 'fondo',
        },
        {
          label: 'frasco de especias',
          categoria: 'otro',
          confidence: 0.95,
          bbox: { x: 10, y: 10, width: 8, height: 8 },
        },
        {
          label: 'isla de cocina',
          categoria: 'encimera',
          confidence: 0.8,
          bbox: { x: 100, y: 500, width: 400, height: 300 },
        },
      ],
      wallColor: '#F5F1EA',
      floorColor: 'not a color',
      notes: '  Cocina luminosa  ',
    })

    expect(result.provider).toBe('gemini')
    expect(result.model).toBe(PHOTO_ANALYSIS_MODEL)
    expect(result.objects).toHaveLength(2)
    expect(result.objects[0]).toMatchObject({
      categoria: 'microondas',
      confianza: 0.91,
      bbox: [0.6, 0.1, 0.2, 0.18],
      nivel: 'encimera',
      profundidad: 'fondo',
    })
    expect(result.objects[1]).toMatchObject({
      categoria: 'encimera',
      label: 'isla de cocina',
      nivel: 'suelo',
      profundidad: 'primero',
    })
    expect(result.wallColor).toBe('#f5f1ea')
    expect(result.floorColor).toBeNull()
    expect(result.notes).toBe('Cocina luminosa')
  })

  it('normalizes window and door openings with their declared wall', () => {
    const result = normalizePhotoAnalysis({
      objects: [
        {
          label: 'ventana lateral',
          categoria: 'ventana',
          confidence: 0.88,
          bbox: { x: 50, y: 200, width: 90, height: 220 },
          nivel: 'pared',
          profundidad: 'fondo',
          pared: 'izquierda',
        },
        {
          label: 'puerta',
          categoria: 'puerta',
          confidence: 0.9,
          bbox: { x: 700, y: 120, width: 120, height: 700 },
        },
      ],
    })

    expect(result.objects.find((object) => object.categoria === 'ventana')).toMatchObject({
      categoria: 'ventana',
      nivel: 'pared',
      pared: 'izquierda',
    })
    expect(result.objects.find((object) => object.categoria === 'puerta')).toMatchObject({
      categoria: 'puerta',
      nivel: 'pared',
      pared: 'fondo',
    })
  })

  it('keeps the kitchen module category and its floor level', () => {
    const result = normalizePhotoAnalysis({
      objects: [{
        label: 'mueble modular de cocina',
        categoria: 'modulo-cocina',
        confidence: 0.93,
        bbox: { x: 400, y: 200, width: 300, height: 700 },
      }],
    })

    expect(result.objects[0]).toMatchObject({
      categoria: 'modulo-cocina',
      nivel: 'suelo',
      profundidad: 'fondo',
    })
    expect(result.objects[0].label).toBe('mueble modular de cocina')
  })

  it('falls back to the label when the category is unknown and clamps boxes', () => {
    const result = normalizePhotoAnalysis({
      objects: [{
        label: 'armario a medida',
        categoria: 'unknown',
        confidence: 4,
        bbox: { x: 900, y: 900, width: 500, height: 500 },
      }],
    })

    expect(result.objects[0].categoria).toBe('mueble')
    expect(result.objects[0].confianza).toBe(1)
    expect(result.objects[0].bbox).toEqual([0.9, 0.9, 0.1, 0.1])
    expect(result.objects[0].nivel).toBe('suelo')
    expect(result.objects[0].profundidad).toBe('primero')
    expect(result.notes).toBeNull()
  })

  it('drops overlapping duplicates and malformed responses', () => {
    const result = normalizePhotoAnalysis({
      objects: [
        {
          label: 'silla',
          categoria: 'silla',
          confidence: 0.9,
          bbox: { x: 100, y: 100, width: 300, height: 300 },
        },
        {
          label: 'silla repetida',
          categoria: 'silla',
          confidence: 0.8,
          bbox: { x: 110, y: 110, width: 300, height: 300 },
        },
        { label: 'roto', categoria: 'silla', bbox: null },
      ],
    })

    expect(result.objects).toHaveLength(1)
    expect(result.objects[0].label).toBe('silla')
    expect(normalizePhotoAnalysis(null).objects).toEqual([])
  })
})
