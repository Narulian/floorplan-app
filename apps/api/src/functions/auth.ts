import { app } from '@azure/functions'
import { emptyResponse, handle, jsonResponse, readJsonObject } from '../lib/http.js'
import {
  buildClearedSessionCookie,
  buildSessionCookie,
  createSessionToken,
  requireSessionUserId,
} from '../lib/session.js'
import { requiredEmail, requiredPassword, requiredString } from '../lib/validation.js'
import * as authService from '../services/auth.service.js'

/**
 * Capa de entrada de autenticación: lee y valida la petición, delega la regla
 * de negocio al servicio y arma la respuesta (incluida la cookie de sesión).
 */

app.http('authRegister', {
  methods: ['POST'],
  authLevel: 'anonymous',
  route: 'v1/auth/register',
  handler: handle(async (request, context) => {
    const body = await readJsonObject(request)
    const email = requiredEmail(body.email)
    const password = requiredPassword(body.password)
    const displayName = requiredString(body.displayName, 'displayName', { min: 2, max: 80 })

    const user = await authService.register({ email, password, displayName })
    const token = await createSessionToken(user.id)

    context.log(`Usuario registrado: ${user.id}`)
    return jsonResponse(201, { user }, { 'set-cookie': buildSessionCookie(token) })
  }),
})

app.http('authLogin', {
  methods: ['POST'],
  authLevel: 'anonymous',
  route: 'v1/auth/login',
  handler: handle(async (request, context) => {
    const body = await readJsonObject(request)
    const email = requiredEmail(body.email)
    const password = requiredPassword(body.password)

    const user = await authService.authenticate({ email, password })
    const token = await createSessionToken(user.id)

    context.log(`Inicio de sesión: ${user.id}`)
    return jsonResponse(200, { user }, { 'set-cookie': buildSessionCookie(token) })
  }),
})

app.http('authLogout', {
  methods: ['POST'],
  authLevel: 'anonymous',
  route: 'v1/auth/logout',
  handler: handle(async () => emptyResponse(204, { 'set-cookie': buildClearedSessionCookie() })),
})

app.http('authMe', {
  methods: ['GET'],
  authLevel: 'anonymous',
  route: 'v1/auth/me',
  handler: handle(async (request) => {
    const userId = await requireSessionUserId(request)
    const user = await authService.getById(userId)
    return jsonResponse(200, { user })
  }),
})
