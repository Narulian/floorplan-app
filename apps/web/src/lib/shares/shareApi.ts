import type { FloorPlan } from '@floorplan/shared'
import { apiRequest } from '../api/httpClient'

export interface CreatedShare {
  token: string
  createdAt: string
  expiresAt: string | null
}

export interface ShareStatus {
  active: boolean
  createdAt: string | null
  expiresAt: string | null
}

export interface SharedPlan {
  projectName: string
  planName: string
  floorPlan: FloorPlan
  updatedAt: string
}

interface SharedPlanResponse {
  project: { name: string }
  plan: { name: string; data: FloorPlan; updatedAt: string }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isCreatedShare(value: unknown): value is CreatedShare {
  return (
    isRecord(value) &&
    typeof value.token === 'string' &&
    value.token.length > 0 &&
    typeof value.createdAt === 'string' &&
    (value.expiresAt === null || typeof value.expiresAt === 'string')
  )
}

function isShareStatus(value: unknown): value is ShareStatus {
  return (
    isRecord(value) &&
    typeof value.active === 'boolean' &&
    (value.createdAt === null || typeof value.createdAt === 'string') &&
    (value.expiresAt === null || typeof value.expiresAt === 'string')
  )
}

function isFloorPlan(value: unknown): value is FloorPlan {
  if (!isRecord(value)) return false
  if (typeof value.id !== 'string' || typeof value.name !== 'string') return false
  if (typeof value.level !== 'number' || !Number.isFinite(value.level)) return false
  if (!Array.isArray(value.rooms) || !Array.isArray(value.walls)) return false
  if (value.wallHeightMeters !== undefined && typeof value.wallHeightMeters !== 'number') return false

  return value.rooms.every((room) => (
    isRecord(room) &&
    typeof room.id === 'string' &&
    Array.isArray(room.outline) &&
    Array.isArray(room.furniture)
  )) && value.walls.every((wall) => (
    isRecord(wall) &&
    typeof wall.id === 'string' &&
    isRecord(wall.start) &&
    isRecord(wall.end)
  ))
}

function isSharedPlanResponse(value: unknown): value is SharedPlanResponse {
  if (!isRecord(value)) return false
  if (!isRecord(value.project) || typeof value.project.name !== 'string') return false
  if (!isRecord(value.plan)) return false

  const plan = value.plan
  if (typeof plan.name !== 'string' || typeof plan.updatedAt !== 'string') return false
  return isFloorPlan(plan.data)
}

function isNoContent(value: unknown): value is undefined {
  return value === undefined
}

function sharePath(projectId: string): string {
  return `/api/v1/projects/${encodeURIComponent(projectId)}/share`
}

/** El token se muestra una sola vez: no existe ningún endpoint para recuperarlo. */
export function createShare(projectId: string, expiresAt?: string): Promise<CreatedShare> {
  const options = expiresAt ? { method: 'POST' as const, body: { expiresAt } } : { method: 'POST' as const }
  return apiRequest(sharePath(projectId), isCreatedShare, options)
}

export function getShareStatus(projectId: string): Promise<ShareStatus> {
  return apiRequest(sharePath(projectId), isShareStatus)
}

export function revokeShare(projectId: string): Promise<void> {
  return apiRequest(sharePath(projectId), isNoContent, { method: 'DELETE' })
}

export async function getSharedPlan(token: string): Promise<SharedPlan> {
  const response = await apiRequest(
    `/api/v1/shared/${encodeURIComponent(token)}`,
    isSharedPlanResponse,
  )
  return {
    projectName: response.project.name,
    planName: response.plan.name,
    floorPlan: response.plan.data,
    updatedAt: response.plan.updatedAt,
  }
}
