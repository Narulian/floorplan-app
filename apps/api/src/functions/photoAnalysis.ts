import { app } from '@azure/functions'
import { isPhotoAnalysisRequest } from '@floorplan/shared'
import { badRequest } from '../lib/errors.js'
import { handle, jsonResponse, readJsonObject } from '../lib/http.js'
import { requireSessionUserId } from '../lib/session.js'
import { analyzePhoto } from '../services/photo-analysis.service.js'

/** Fotos en base64: hasta 6 M caracteres, sin alterar el límite de los planos. */
const MAX_PHOTO_BODY_CHARS = 6_000_000

app.http('photoAnalysis', {
  methods: ['POST'],
  authLevel: 'anonymous',
  route: 'v1/photo-analysis',
  handler: handle(async (request, context) => {
    await requireSessionUserId(request)
    const body = await readJsonObject(request, MAX_PHOTO_BODY_CHARS)
    if (!isPhotoAnalysisRequest(body)) {
      throw badRequest('Se necesita una imagen JPEG, PNG o WEBP válida en base64')
    }

    const result = await analyzePhoto(body)
    context.log(`Análisis de foto completado: ${result.objects.length} objeto(s) con ${result.model}`)
    return jsonResponse(200, result)
  }),
})
