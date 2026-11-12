import { app } from '@azure/functions'
import { findOwnedProject, planSummarySelect, projectSummarySelect } from '../lib/access.js'
import { badRequest } from '../lib/errors.js'
import { emptyResponse, getRouteParam, handle, jsonResponse, readJsonObject } from '../lib/http.js'
import { prisma } from '../lib/prisma.js'
import { requireSessionUserId } from '../lib/session.js'
import { optionalString, requiredString } from '../lib/validation.js'

const NAME_OPTIONS = { min: 1, max: 120 }

app.http('projectsList', {
  methods: ['GET'],
  authLevel: 'anonymous',
  route: 'v1/projects',
  handler: handle(async (request) => {
    const userId = await requireSessionUserId(request)
    const projects = await prisma.project.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      select: { ...projectSummarySelect, _count: { select: { plans: true } } },
    })
    return jsonResponse(200, { projects })
  }),
})

app.http('projectsCreate', {
  methods: ['POST'],
  authLevel: 'anonymous',
  route: 'v1/projects',
  handler: handle(async (request, context) => {
    const userId = await requireSessionUserId(request)
    const body = await readJsonObject(request)
    const name = requiredString(body.name, 'name', NAME_OPTIONS)

    const project = await prisma.project.create({
      data: { userId, name },
      select: projectSummarySelect,
    })
    context.log(`Proyecto creado: ${project.id}`)
    return jsonResponse(201, { project })
  }),
})

app.http('projectsGet', {
  methods: ['GET'],
  authLevel: 'anonymous',
  route: 'v1/projects/{projectId}',
  handler: handle(async (request) => {
    const userId = await requireSessionUserId(request)
    const projectId = getRouteParam(request, 'projectId')
    const project = await findOwnedProject(projectId, userId)

    const plans = await prisma.plan.findMany({
      where: { projectId: project.id },
      orderBy: { updatedAt: 'desc' },
      select: planSummarySelect,
    })
    return jsonResponse(200, { project: { ...project, plans } })
  }),
})

app.http('projectsUpdate', {
  methods: ['PATCH'],
  authLevel: 'anonymous',
  route: 'v1/projects/{projectId}',
  handler: handle(async (request) => {
    const userId = await requireSessionUserId(request)
    const projectId = getRouteParam(request, 'projectId')
    await findOwnedProject(projectId, userId)

    const body = await readJsonObject(request)
    const name = optionalString(body.name, 'name', NAME_OPTIONS)
    if (name === undefined) {
      throw badRequest('No hay campos para actualizar (se admite "name")')
    }

    const project = await prisma.project.update({
      where: { id: projectId },
      data: { name },
      select: projectSummarySelect,
    })
    return jsonResponse(200, { project })
  }),
})

app.http('projectsDelete', {
  methods: ['DELETE'],
  authLevel: 'anonymous',
  route: 'v1/projects/{projectId}',
  handler: handle(async (request, context) => {
    const userId = await requireSessionUserId(request)
    const projectId = getRouteParam(request, 'projectId')
    await findOwnedProject(projectId, userId)

    // Las relaciones en cascada del esquema eliminan también sus planos.
    await prisma.project.delete({ where: { id: projectId } })
    context.log(`Proyecto eliminado: ${projectId}`)
    return emptyResponse(204)
  }),
})
