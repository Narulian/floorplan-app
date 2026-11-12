import { app } from '@azure/functions'
import { Prisma } from '@prisma/client'
import { findOwnedPlan, findOwnedProject, planSummarySelect } from '../lib/access.js'
import { badRequest } from '../lib/errors.js'
import { emptyResponse, getRouteParam, handle, jsonResponse, readJsonObject } from '../lib/http.js'
import { prisma } from '../lib/prisma.js'
import { requireSessionUserId } from '../lib/session.js'
import { optionalString, requiredPlanData, requiredString } from '../lib/validation.js'

const NAME_OPTIONS = { min: 1, max: 120 }

app.http('plansList', {
  methods: ['GET'],
  authLevel: 'anonymous',
  route: 'v1/projects/{projectId}/plans',
  handler: handle(async (request) => {
    const userId = await requireSessionUserId(request)
    const projectId = getRouteParam(request, 'projectId')
    await findOwnedProject(projectId, userId)

    const plans = await prisma.plan.findMany({
      where: { projectId },
      orderBy: { updatedAt: 'desc' },
      select: planSummarySelect,
    })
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
    await findOwnedProject(projectId, userId)

    const body = await readJsonObject(request)
    const name = requiredString(body.name, 'name', NAME_OPTIONS)
    const data = requiredPlanData(body.data)

    const plan = await prisma.plan.create({
      data: { projectId, name, data: data as Prisma.InputJsonValue },
      select: planSummarySelect,
    })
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
    const plan = await findOwnedPlan(planId, userId)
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
    await findOwnedPlan(planId, userId)

    const body = await readJsonObject(request)
    const name = optionalString(body.name, 'name', NAME_OPTIONS)
    const hasData = Object.prototype.hasOwnProperty.call(body, 'data')
    if (name === undefined && !hasData) {
      throw badRequest('No hay campos para actualizar (se admiten "name" y "data")')
    }

    const plan = await prisma.plan.update({
      where: { id: planId },
      data: {
        ...(name !== undefined ? { name } : {}),
        ...(hasData ? { data: requiredPlanData(body.data) as Prisma.InputJsonValue } : {}),
      },
      select: planSummarySelect,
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
    await findOwnedPlan(planId, userId)

    await prisma.plan.delete({ where: { id: planId } })
    context.log(`Plano eliminado: ${planId}`)
    return emptyResponse(204)
  }),
})
