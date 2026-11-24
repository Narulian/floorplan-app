export type FieldErrors = Readonly<Record<string, string>>

interface ApiErrorOptions {
  code?: string
  fieldErrors?: FieldErrors
  timedOut?: boolean
}

export class ApiError extends Error {
  readonly status: number
  readonly code: string | undefined
  readonly fieldErrors: FieldErrors
  readonly timedOut: boolean

  constructor(status: number, message: string, options: ApiErrorOptions = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = options.code
    this.fieldErrors = options.fieldErrors ?? {}
    this.timedOut = options.timedOut ?? false
  }
}

export const API_CONNECTION_RESTORED_EVENT = 'floorplan:api-connection-restored'

let apiConnectionFailed = false

export function reportApiConnectionFailure(): void {
  apiConnectionFailed = true
}

export function reportApiConnectionResponse(): void {
  if (!apiConnectionFailed) return
  apiConnectionFailed = false
  window.dispatchEvent(new Event(API_CONNECTION_RESTORED_EVENT))
}

type JsonGuard<T> = (value: unknown) => value is T
type ApiRequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  body?: unknown
  timeoutMs?: number
}

const DEFAULT_TIMEOUT_MS = 10_000
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '')

export async function apiRequest<T>(
  path: string,
  guard: JsonGuard<T>,
  options: ApiRequestOptions = {},
): Promise<T> {
  const controller = new AbortController()
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS
  let timedOut = false
  const timeout = window.setTimeout(() => {
    timedOut = true
    controller.abort()
  }, timeoutMs)
  const url = `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`
  const headers = new Headers({ Accept: 'application/json' })
  const init: RequestInit = {
    method: options.method ?? 'GET',
    credentials: 'include',
    signal: controller.signal,
    headers,
  }

  if (options.body !== undefined) {
    headers.set('Content-Type', 'application/json')
    init.body = JSON.stringify(options.body)
  }

  try {
    let response: Response
    try {
      response = await fetch(url, init)
      reportApiConnectionResponse()
    } catch (error) {
      if (timedOut) {
        throw new ApiError(0, 'La solicitud tardó demasiado. Inténtalo nuevamente.', { timedOut: true })
      }
      if (error instanceof TypeError) {
        reportApiConnectionFailure()
        throw new ApiError(0, 'No pudimos conectar con el servicio. Revisa tu conexión e inténtalo nuevamente.')
      }
      throw error
    }

    if (!response.ok) {
      const errorBody = await readErrorBody(response)
      const hasJsonBody = response.headers.get('content-type')?.includes('application/json') ?? false
      const apiError = createApiError(response.status, errorBody, path, hasJsonBody)
      if (response.status === 401 && !isAuthEntryPoint(path)) {
        window.dispatchEvent(new Event('floorplan:auth-expired'))
      }
      throw apiError
    }

    if (response.status === 204) {
      const noContent: unknown = undefined
      if (guard(noContent)) return noContent
      throw new ApiError(response.status, 'El servicio devolvió una respuesta inesperada.')
    }

    const raw = await response.text()
    let value: unknown
    try {
      value = JSON.parse(raw) as unknown
    } catch {
      throw new ApiError(response.status, 'El servicio devolvió una respuesta inesperada.')
    }
    if (!guard(value)) {
      throw new ApiError(response.status, 'El servicio devolvió una respuesta inesperada.')
    }
    return value
  } catch (error) {
    if (timedOut && error instanceof DOMException && error.name === 'AbortError') {
      throw new ApiError(0, 'La solicitud tardó demasiado. Inténtalo nuevamente.', { timedOut: true })
    }
    if (error instanceof TypeError) {
      reportApiConnectionFailure()
      throw new ApiError(0, 'No pudimos conectar con el servicio. Revisa tu conexión e inténtalo nuevamente.')
    }
    throw error
  } finally {
    window.clearTimeout(timeout)
  }
}

function isAuthEntryPoint(path: string): boolean {
  return ['/auth/login', '/auth/me'].some((suffix) => path.endsWith(suffix))
}

async function readErrorBody(response: Response): Promise<unknown> {
  const raw = await response.text()
  if (!raw) return undefined
  try {
    return JSON.parse(raw) as unknown
  } catch {
    return undefined
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function readStringMap(value: unknown): Record<string, string> {
  if (!isRecord(value)) return {}
  const result: Record<string, string> = {}
  for (const [field, message] of Object.entries(value)) {
    if (typeof message === 'string') result[field] = message
  }
  return result
}

function serverFieldErrors(message: string): Record<string, string> {
  const quotedField = message.match(/campo\s+"([^"]+)"/i)?.[1]
  if (quotedField) return { [quotedField]: message }
  if (/contraseña/i.test(message)) return { password: message }
  return {}
}

function createApiError(status: number, body: unknown, path: string, hasJsonBody: boolean): ApiError {
  const record = isRecord(body) ? body : {}
  const serverMessage = typeof record.error === 'string' ? record.error : undefined
  const code = typeof record.code === 'string' ? record.code : undefined
  const fieldErrors = {
    ...serverFieldErrors(serverMessage ?? ''),
    ...readStringMap(record.fieldErrors),
    ...readStringMap(record.errors),
  }

  if (status === 400 || status === 422) {
    return new ApiError(
      status,
      serverMessage ?? 'Revisa la información ingresada e inténtalo nuevamente.',
      { code, fieldErrors },
    )
  }
  if (status === 401) {
    const isLogin = path.endsWith('/auth/login')
    return new ApiError(
      status,
      isLogin
        ? serverMessage ?? 'Correo o contraseña incorrectos.'
        : 'Tu sesión expiró. Vuelve a ingresar.',
      { code },
    )
  }
  if (status === 404) return new ApiError(status, 'No encontramos lo que buscas.', { code })
  if (status === 409) {
    return new ApiError(status, serverMessage ?? 'Ya existe un registro con esos datos.', { code })
  }
  if (status === 413) return new ApiError(status, 'La solicitud es demasiado grande.', { code })
  if (status >= 500) {
    if (!hasJsonBody) {
      return new ApiError(
        status,
        'No pudimos conectar con el servicio. Revisa tu conexión e inténtalo nuevamente.',
        { code },
      )
    }
    return new ApiError(status, 'No pudimos completar la solicitud. Inténtalo más tarde.', { code })
  }
  return new ApiError(status, 'No pudimos completar la solicitud. Inténtalo nuevamente.', { code })
}
