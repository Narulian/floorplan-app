import { app } from '@azure/functions'
import { Prisma } from '@prisma/client'
import { publicUserSelect } from '../lib/access.js'
import { conflict, HttpError, unauthorized } from '../lib/errors.js'
import { emptyResponse, handle, readJsonObject, jsonResponse } from '../lib/http.js'
import { prisma } from '../lib/prisma.js'
import {
  buildClearedSessionCookie,
  buildSessionCookie,
  createSessionToken,
  hashPassword,
  requireSessionUserId,
  verifyPassword,
} from '../lib/session.js'
import { requiredEmail, requiredPassword, requiredString } from '../lib/validation.js'

const INVALID_CREDENTIALS = 'Correo o contraseña incorrectos'

app.http('authRegister', {
  methods: ['POST'],
  authLevel: 'anonymous',
  route: 'v1/auth/register',
  handler: handle(async (request, context) => {
    const body = await readJsonObject(request)
    const email = requiredEmail(body.email)
    const password = requiredPassword(body.password)
    const displayName = requiredString(body.displayName, 'displayName', { min: 2, max: 80 })

    const passwordHash = await hashPassword(password)

    let user
    try {
      user = await prisma.user.create({
        data: { email, passwordHash, displayName },
        select: publicUserSelect,
      })
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw conflict('Ya existe una cuenta con ese correo electrónico')
      }
      throw error
    }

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

    const record = await prisma.user.findUnique({
      where: { email },
      select: { ...publicUserSelect, passwordHash: true },
    })

    if (!record) {
      throw new HttpError(401, INVALID_CREDENTIALS)
    }

    const passwordMatches = await verifyPassword(password, record.passwordHash)
    if (!passwordMatches) {
      throw new HttpError(401, INVALID_CREDENTIALS)
    }

    const { passwordHash: _passwordHash, ...user } = record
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
    const user = await prisma.user.findUnique({ where: { id: userId }, select: publicUserSelect })
    if (!user) {
      throw unauthorized()
    }
    return jsonResponse(200, { user })
  }),
})
