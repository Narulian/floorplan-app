import { app } from '@azure/functions'
import {
  emptyResponse,
  getRouteParam,
  handle,
  jsonResponse,
  readOptionalJsonObject,
} from '../lib/http.js'
import { requireSessionUserId } from '../lib/session.js'
import { optionalFutureDate, requiredShareToken } from '../lib/validation.js'
import * as shareService from '../services/share.service.js'

/**
 * Capa de entrada de enlaces compartidos. Las tres operaciones de gestión
 * exigen sesión y propiedad (la comprueba el servicio); la lectura pública no
 * lee cookies. El preflight OPTIONS ya lo cubre `v1/{*rest}`.
 */

const NO_STORE = { 'cache-control': 'no-store' }

app.http('sharesCreate', {
  methods: ['POST'],
  authLevel: 'anonymous',
  route: 'v1/projects/{projectId}/share',
  handler: handle(async (request, context) => {
    const userId = await requireSessionUserId(request)
    const projectId = getRouteParam(request, 'projectId')
    const body = await readOptionalJsonObject(request)
    const expiresAt = optionalFutureDate(body.expiresAt, 'expiresAt')

    const share = await shareService.create(userId, projectId, expiresAt)

    context.log(`Enlace compartido creado para el proyecto: ${projectId}`)
    return jsonResponse(201, share, NO_STORE)
  }),
})

app.http('sharesGet', {
  methods: ['GET'],
  authLevel: 'anonymous',
  route: 'v1/projects/{projectId}/share',
  handler: handle(async (request) => {
    const userId = await requireSessionUserId(request)
    const projectId = getRouteParam(request, 'projectId')
    const status = await shareService.getStatus(userId, projectId)
    return jsonResponse(200, status, NO_STORE)
  }),
})

app.http('sharesRevoke', {
  methods: ['DELETE'],
  authLevel: 'anonymous',
  route: 'v1/projects/{projectId}/share',
  handler: handle(async (request, context) => {
    const userId = await requireSessionUserId(request)
    const projectId = getRouteParam(request, 'projectId')

    await shareService.revoke(userId, projectId)

    context.log(`Enlace compartido revocado para el proyecto: ${projectId}`)
    return emptyResponse(204, NO_STORE)
  }),
})

app.http('sharedGet', {
  methods: ['GET'],
  authLevel: 'anonymous',
  route: 'v1/shared/{token}',
  handler: handle(async (request) => {
    const token = requiredShareToken(getRouteParam(request, 'token'))
    const shared = await shareService.getShared(token)
    return jsonResponse(200, shared, NO_STORE)
  }),
})
