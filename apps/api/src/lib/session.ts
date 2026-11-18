import bcrypt from 'bcryptjs'
import { jwtVerify, SignJWT } from 'jose'
import type { HttpRequest } from '@azure/functions'
import { unauthorized } from './errors.js'

const COOKIE_NAME = 'fp_session'
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7 // 7 días
const BCRYPT_ROUNDS = 12
const MIN_SECRET_LENGTH = 32

function sessionSecret(): Uint8Array {
  const secret = process.env.SESSION_SECRET
  if (!secret || secret.length < MIN_SECRET_LENGTH) {
    throw new Error(
      `SESSION_SECRET no está configurado o es demasiado corto (mínimo ${MIN_SECRET_LENGTH} caracteres)`,
    )
  }
  return new TextEncoder().encode(secret)
}

/** En producción (Azure Functions) la cookie viaja solo por HTTPS. */
function shouldUseSecureCookie(): boolean {
  return Boolean(process.env.WEBSITE_SITE_NAME) || process.env.NODE_ENV === 'production'
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, BCRYPT_ROUNDS)
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash)
}

export async function createSessionToken(userId: string): Promise<string> {
  return new SignJWT({})
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(sessionSecret())
}

function readCookie(request: HttpRequest, name: string): string | null {
  const header = request.headers.get('cookie')
  if (!header) {
    return null
  }
  for (const part of header.split(';')) {
    const trimmed = part.trim()
    const separator = trimmed.indexOf('=')
    if (separator === -1) {
      continue
    }
    if (trimmed.slice(0, separator) === name) {
      const value = trimmed.slice(separator + 1)
      return value === '' ? null : value
    }
  }
  return null
}

/** Devuelve el id del usuario autenticado o `null` si no hay sesión válida. */
export async function readSessionUserId(request: HttpRequest): Promise<string | null> {
  const token = readCookie(request, COOKIE_NAME)
  if (!token) {
    return null
  }
  try {
    const { payload } = await jwtVerify(token, sessionSecret(), { algorithms: ['HS256'] })
    return typeof payload.sub === 'string' && payload.sub !== '' ? payload.sub : null
  } catch {
    return null
  }
}

/** Como `readSessionUserId`, pero lanza 401 si no hay sesión. */
export async function requireSessionUserId(request: HttpRequest): Promise<string> {
  const userId = await readSessionUserId(request)
  if (!userId) {
    throw unauthorized()
  }
  return userId
}

export function buildSessionCookie(token: string): string {
  return serializeCookie(token, SESSION_TTL_SECONDS)
}

export function buildClearedSessionCookie(): string {
  return serializeCookie('', 0)
}

function serializeCookie(value: string, maxAgeSeconds: number): string {
  const sameSite = sessionSameSite()
  const parts = [
    `${COOKIE_NAME}=${value}`,
    'Path=/',
    'HttpOnly',
    `SameSite=${sameSite}`,
    `Max-Age=${maxAgeSeconds}`,
  ]
  // `SameSite=None` solo es válido junto a `Secure`; en Azure siempre es HTTPS.
  if (sameSite === 'None' || shouldUseSecureCookie()) {
    parts.push('Secure')
  }
  return parts.join('; ')
}

/**
 * `Lax` funciona cuando la web y la API comparten sitio (distinto puerto en
 * localhost). Si se despliegan en dominios distintos hay que usar `None` y
 * HTTPS, configurando `SESSION_COOKIE_SAME_SITE=None`.
 */
function sessionSameSite(): 'Lax' | 'Strict' | 'None' {
  const configured = (process.env.SESSION_COOKIE_SAME_SITE ?? 'Lax').trim().toLowerCase()
  if (configured === 'none') return 'None'
  if (configured === 'strict') return 'Strict'
  return 'Lax'
}
