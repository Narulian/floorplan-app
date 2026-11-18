import { badRequest } from './errors.js'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
/** bcrypt solo considera los primeros 72 bytes de la contraseña. */
const PASSWORD_MAX_LENGTH = 72

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

type StringOptions = { min?: number; max?: number }

function normalizeString(value: unknown, field: string, options: StringOptions = {}): string {
  if (typeof value !== 'string') {
    throw badRequest(`El campo "${field}" debe ser texto`)
  }
  const trimmed = value.trim()
  const min = options.min ?? 1
  const max = options.max ?? 191
  if (trimmed.length < min) {
    throw badRequest(`El campo "${field}" debe tener al menos ${min} caracteres`)
  }
  if (trimmed.length > max) {
    throw badRequest(`El campo "${field}" no puede superar los ${max} caracteres`)
  }
  return trimmed
}

export function requiredString(value: unknown, field: string, options: StringOptions = {}): string {
  return normalizeString(value, field, options)
}

export function optionalString(
  value: unknown,
  field: string,
  options: StringOptions = {},
): string | undefined {
  if (value === undefined || value === null) {
    return undefined
  }
  return normalizeString(value, field, options)
}

export function requiredEmail(value: unknown): string {
  const email = requiredString(value, 'email', { max: 191 }).toLowerCase()
  if (!EMAIL_PATTERN.test(email)) {
    throw badRequest('El campo "email" no es una dirección de correo válida')
  }
  return email
}

export function requiredPassword(value: unknown): string {
  if (typeof value !== 'string') {
    throw badRequest('El campo "password" debe ser texto')
  }
  if (value.length < 8) {
    throw badRequest('La contraseña debe tener al menos 8 caracteres')
  }
  if (value.length > PASSWORD_MAX_LENGTH) {
    throw badRequest(`La contraseña no puede superar los ${PASSWORD_MAX_LENGTH} caracteres`)
  }
  return value
}

/**
 * Valida el contenido de un plano: cualquier valor JSON salvo `undefined`.
 * Se exige un objeto o arreglo para que el cliente no guarde escalares sueltos.
 */
export function requiredPlanData(value: unknown): unknown {
  if (typeof value === 'undefined') {
    throw badRequest('El campo "data" es obligatorio')
  }
  if (value === null) {
    throw badRequest('El campo "data" no puede ser nulo')
  }
  if (typeof value !== 'object') {
    throw badRequest('El campo "data" debe ser un objeto o arreglo JSON')
  }
  return value
}

/** 32 bytes aleatorios en base64url sin padding: exactamente 43 caracteres. */
const SHARE_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/

/** Valida el token públicamente compartido antes de consultar la base. */
export function requiredShareToken(value: unknown): string {
  if (typeof value !== 'string' || !SHARE_TOKEN_PATTERN.test(value)) {
    throw badRequest('El campo "token" no tiene un formato válido')
  }
  return value
}

const ISO_DATETIME_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/

/** Caducidad opcional de un enlace: ausente o `null` equivale a "no caduca". */
export function optionalFutureDate(value: unknown, field: string): Date | null {
  if (value === undefined || value === null) {
    return null
  }
  if (typeof value !== 'string' || !ISO_DATETIME_PATTERN.test(value)) {
    throw badRequest(`El campo "${field}" debe ser una fecha ISO 8601 con zona horaria`)
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime()) || date.getTime() <= Date.now()) {
    throw badRequest(`El campo "${field}" debe ser una fecha futura`)
  }
  return date
}
