import {
  validateName,
  type FloorPlan,
} from '@floorplan/shared'
import {
  ApiError,
  reportApiConnectionFailure,
  reportApiConnectionResponse,
} from './httpClient'

export interface SharedPlan {
  project: { name: string }
  plan: { name: string; data: FloorPlan; updatedAt: string }
}

const DEFAULT_TIMEOUT_MS = 10_000
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '')
const UNAVAILABLE_MESSAGE = 'Este enlace ya no está disponible. Pide uno nuevo a la inmobiliaria.'
const CONNECTION_MESSAGE = 'No pudimos cargar esta propiedad. Revisa tu conexión e inténtalo nuevamente.'
const INVALID_RESPONSE_MESSAGE = 'El enlace devolvió información que no podemos mostrar.'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function isPoint(value: unknown): boolean {
  return isRecord(value) && isFiniteNumber(value.x) && isFiniteNumber(value.y)
}

function isFurniture(value: unknown): boolean {
  return isRecord(value)
    && typeof value.id === 'string'
    && typeof value.name === 'string'
    && typeof value.category === 'string'
    && Array.isArray(value.position)
    && value.position.length === 3
    && value.position.every(isFiniteNumber)
    && Array.isArray(value.size)
    && value.size.length === 3
    && value.size.every(isFiniteNumber)
    && value.size.every((dimension) => dimension > 0)
    && typeof value.color === 'string'
    && typeof value.note === 'string'
    && typeof value.locked === 'boolean'
    && (value.photo === undefined || typeof value.photo === 'string')
}

function isRoom(value: unknown): boolean {
  return isRecord(value)
    && typeof value.id === 'string'
    && typeof value.name === 'string'
    && validateName(value.name) === null
    && ['living', 'bedroom', 'bathroom', 'kitchen', 'other'].includes(String(value.kind))
    && (value.type === undefined || typeof value.type === 'string')
    && Array.isArray(value.outline)
    && value.outline.length >= 3
    && value.outline.every(isPoint)
    && Array.isArray(value.furniture)
    && value.furniture.every(isFurniture)
    && (value.wallColor === undefined || typeof value.wallColor === 'string')
    && (value.floorColor === undefined || typeof value.floorColor === 'string')
    && (value.floorLocked === undefined || typeof value.floorLocked === 'boolean')
}

function isWall(value: unknown): boolean {
  return isRecord(value)
    && typeof value.id === 'string'
    && isPoint(value.start)
    && isPoint(value.end)
    && isFiniteNumber(value.thicknessMeters)
    && value.thicknessMeters > 0
    && isFiniteNumber(value.heightMeters)
    && value.heightMeters > 0
    && Array.isArray(value.roomIds)
    && value.roomIds.every((roomId) => typeof roomId === 'string')
    && typeof value.locked === 'boolean'
    && (value.color === undefined || typeof value.color === 'string')
}

function isFloorPlan(value: unknown): value is FloorPlan {
  return isRecord(value)
    && typeof value.id === 'string'
    && typeof value.name === 'string'
    && validateName(value.name) === null
    && isFiniteNumber(value.level)
    && Number.isSafeInteger(value.level)
    && value.level > 0
    && Array.isArray(value.rooms)
    && value.rooms.every(isRoom)
    && Array.isArray(value.walls)
    && value.walls.every(isWall)
    && (value.wallHeightMeters === undefined || (isFiniteNumber(value.wallHeightMeters) && value.wallHeightMeters > 0))
}

function isSharedPlan(value: unknown): value is SharedPlan {
  if (!isRecord(value) || !isRecord(value.project) || !isRecord(value.plan)) return false
  const projectName = value.project.name
  const plan = value.plan
  return typeof projectName === 'string'
    && validateName(projectName) === null
    && typeof plan.name === 'string'
    && validateName(plan.name) === null
    && isFloorPlan(plan.data)
    && typeof plan.updatedAt === 'string'
    && plan.updatedAt.length > 0
}

export async function getSharedPlan(token: string): Promise<SharedPlan> {
  const controller = new AbortController()
  let timedOut = false
  const timeout = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, DEFAULT_TIMEOUT_MS)

  try {
    let response: Response
    try {
      response = await fetch(`${API_BASE_URL}/api/v1/shared/${encodeURIComponent(token)}`, {
        method: 'GET',
        credentials: 'omit',
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      })
      reportApiConnectionResponse()
    } catch (error) {
      if (timedOut) throw new ApiError(0, CONNECTION_MESSAGE, { timedOut: true })
      if (error instanceof TypeError || (error instanceof Error && error.name === 'AbortError')) {
        if (error instanceof TypeError) reportApiConnectionFailure()
        throw new ApiError(0, CONNECTION_MESSAGE)
      }
      throw error
    }

    if (response.status === 404) throw new ApiError(404, UNAVAILABLE_MESSAGE)
    if (!response.ok) throw new ApiError(response.status, CONNECTION_MESSAGE)

    let value: unknown
    try {
      value = await response.json() as unknown
    } catch {
      if (timedOut) throw new ApiError(0, CONNECTION_MESSAGE, { timedOut: true })
      throw new ApiError(response.status, INVALID_RESPONSE_MESSAGE)
    }
    if (!isSharedPlan(value)) throw new ApiError(response.status, INVALID_RESPONSE_MESSAGE)
    return value
  } finally {
    clearTimeout(timeout)
  }
}