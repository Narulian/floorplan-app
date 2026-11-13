import { app } from '@azure/functions'
import type { Prisma } from '@prisma/client'
import { badRequest } from '../lib/errors.js'
import { emptyResponse, getRouteParam, handle, jsonResponse, readJsonObject } from '../lib/http.js'
import { requireSessionUserId } from '../lib/session.js'
import { optionalString, requiredPlanData, requiredString } from '../lib/validation.js'
import * as planService from '../services/plan.service.js'

/**
 * Capa de entrada de planos: valida parámetros y cuerpo, delega en el servicio
 * y traduce el resultado a HTTP. No consulta la base de datos.
 */

const NAME_OPTIONS = { min: 1, max: 120 }

app.http('plansList', {
  methods: ['GET'],
  authLevel: 'anonymous',
  route: 'v1/projects/{projectId}/plans',
  handler: handle(async (request) => {
    const userId = await requireSessionUserId(request)
    const projectId = getRouteParam(request, 'projectId')
    const plans = await planService.list(userId, projectId)
    return jsonResponse(200, { plans })
  }),
})

app.http('plansCreate', {
  methods: ['POST'],
  authLevel: 'anonymous',
  route: 'v1/projects/{projectId}/plans',
  handler: handle(async (request, context) => {
    const userId = await requireSessionUserId(request)
    const projectId = getRouteParam(request, 'projectId')

    const body = await readJsonObject(request)
    const name = requiredString(body.name, 'name', NAME_OPTIONS)
    const data = requiredPlanData(body.data) as Prisma.InputJsonValue

    const plan = await planService.create(userId, projectId, { name, data })

    context.log(`Plano creado: ${plan.id}`)
    return jsonResponse(201, { plan })
  }),
})

app.http('plansGet', {
  methods: ['GET'],
  authLevel: 'anonymous',
  route: 'v1/plans/{planId}',
  handler: handle(async (request) => {
    const userId = await requireSessionUserId(request)
    const planId = getRouteParam(request, 'planId')
    const plan = await planService.get(userId, planId)
    return jsonResponse(200, { plan })
  }),
})

app.http('plansUpdate', {
  methods: ['PATCH'],
  authLevel: 'anonymous',
  route: 'v1/plans/{planId}',
  handler: handle(async (request) => {
    const userId = await requireSessionUserId(request)
    const planId = getRouteParam(request, 'planId')

    const body = await readJsonObject(request)
    const name = optionalString(body.name, 'name', NAME_OPTIONS)
    const hasData = Object.prototype.hasOwnProperty.call(body, 'data')
    if (name === undefined && !hasData) {
      throw badRequest('No hay campos para actualizar (se admiten "name" y "data")')
    }

    const data = hasData
      ? (requiredPlanData(body.data) as Prisma.InputJsonValue)
      : undefined

    const plan = await planService.update(userId, planId, {
      ...(name !== undefined ? { name } : {}),
      ...(data !== undefined ? { data } : {}),
    })
    return jsonResponse(200, { plan })
  }),
})

app.http('plansDelete', {
  methods: ['DELETE'],
  authLevel: 'anonymous',
  route: 'v1/plans/{planId}',
  handler: handle(async (request, context) => {
    const userId = await requireSessionUserId(request)
    const planId = getRouteParam(request, 'planId')

    await planService.remove(userId, planId)

    context.log(`Plano eliminado: ${planId}`)
    return emptyResponse(204)
  }),
})
