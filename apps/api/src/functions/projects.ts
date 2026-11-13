import { app } from '@azure/functions'
import { badRequest } from '../lib/errors.js'
import { emptyResponse, getRouteParam, handle, jsonResponse, readJsonObject } from '../lib/http.js'
import { requireSessionUserId } from '../lib/session.js'
import { optionalString, requiredString } from '../lib/validation.js'
import * as projectService from '../services/project.service.js'

/**
 * Capa de entrada de proyectos: valida parámetros y cuerpo, delega en el
 * servicio y traduce el resultado a HTTP. No consulta la base de datos.
 */

const NAME_OPTIONS = { min: 1, max: 120 }

app.http('projectsList', {
  methods: ['GET'],
  authLevel: 'anonymous',
  route: 'v1/projects',
  handler: handle(async (request) => {
    const userId = await requireSessionUserId(request)
    const projects = await projectService.list(userId)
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

    const project = await projectService.create(userId, name)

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
    const project = await projectService.get(userId, projectId)
    return jsonResponse(200, { project })
  }),
})

app.http('projectsUpdate', {
  methods: ['PATCH'],
  authLevel: 'anonymous',
  route: 'v1/projects/{projectId}',
  handler: handle(async (request) => {
    const userId = await requireSessionUserId(request)
    const projectId = getRouteParam(request, 'projectId')

    const body = await readJsonObject(request)
    const name = optionalString(body.name, 'name', NAME_OPTIONS)
    if (name === undefined) {
      throw badRequest('No hay campos para actualizar (se admite "name")')
    }

    const project = await projectService.rename(userId, projectId, name)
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

    await projectService.remove(userId, projectId)

    context.log(`Proyecto eliminado: ${projectId}`)
    return emptyResponse(204)
  }),
})
