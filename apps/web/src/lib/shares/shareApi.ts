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
