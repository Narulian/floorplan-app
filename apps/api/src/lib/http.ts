import type { HttpRequest, HttpResponseInit, InvocationContext } from '@azure/functions'
import { corsHeaders } from './cors.js'
import { badRequest, HttpError, tooLarge } from './errors.js'

/** Cuerpo máximo aceptado para un plano (1 MB de JSON). */
const MAX_BODY_BYTES = 1_000_000

export type RouteHandler = (
  request: HttpRequest,
  context: InvocationContext,
) => Promise<HttpResponseInit>

export function jsonResponse(
  status: number,
  body: unknown,
  headers: Record<string, string> = {},
): HttpResponseInit {
  return {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', ...headers },
    body: JSON.stringify(body),
  }
}

export function emptyResponse(status: number, headers: Record<string, string> = {}): HttpResponseInit {
  return { status, headers }
}

/**
 * Envuelve un manejador para convertir `HttpError` en su respuesta JSON y
 * cualquier otro fallo en un 500 genérico (sin filtrar detalles ni el stack).
 */
export function handle(handler: RouteHandler): RouteHandler {
  return async (request, context) => {
    const cors = corsHeaders(request)
    try {
      const response = await handler(request, context)
      return {
        ...response,
        headers: {
          ...cors,
          // Nuestros helpers siempre devuelven un objeto plano de cabeceras.
          ...(response.headers as Record<string, string> | undefined),
        },
      }
    } catch (error) {
      if (error instanceof HttpError) {
        return jsonResponse(error.status, { error: error.message }, cors)
      }
      context.error('Error no controlado en la API', error)
      return jsonResponse(500, { error: 'Error interno del servidor' }, cors)
    }
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function parseJsonObject(raw: string): Record<string, unknown> {
  if (raw.length > MAX_BODY_BYTES) {
    throw tooLarge(`El cuerpo supera el máximo permitido (${MAX_BODY_BYTES} caracteres)`)
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw badRequest('El cuerpo debe ser JSON válido')
  }
  if (!isPlainObject(parsed)) {
    throw badRequest('El cuerpo debe ser un objeto JSON')
  }
  return parsed
}

/** Lee y valida que el cuerpo sea un objeto JSON. */
export async function readJsonObject(request: HttpRequest): Promise<Record<string, unknown>> {
  let raw: string
  try {
    raw = await request.text()
  } catch {
    throw badRequest('No se pudo leer el cuerpo de la petición')
  }
  if (raw.trim() === '') {
    throw badRequest('El cuerpo de la petición es obligatorio')
  }
  return parseJsonObject(raw)
}

/** Igual que `readJsonObject`, pero admite una petición sin cuerpo (`{}`). */
export async function readOptionalJsonObject(request: HttpRequest): Promise<Record<string, unknown>> {
  let raw: string
  try {
    raw = await request.text()
  } catch {
    throw badRequest('No se pudo leer el cuerpo de la petición')
  }
  if (raw.trim() === '') {
    return {}
  }
  return parseJsonObject(raw)
}

export function getRouteParam(request: HttpRequest, name: string): string {
  const value = request.params?.[name]
  if (!value) {
    throw badRequest(`Falta el parámetro de ruta "${name}"`)
  }
  return value
}
