import { createHash, randomBytes } from 'node:crypto'
import { notFound } from '../lib/errors.js'
import * as shareRepository from '../repositories/share.repository.js'
import { requireOwned as requireOwnedProject } from './project.service.js'

/**
 * Reglas de negocio de los enlaces públicos de solo lectura. La propiedad del
 * proyecto se comprueba con el servicio de proyectos: si es ajeno, 404.
 * El token en claro solo existe en memoria: se entrega al crearlo y se descarta.
 */

const TOKEN_BYTES = 32

function hashToken(token: string): string {
  return createHash('sha256').update(token, 'utf8').digest('hex')
}

/** Crea o regenera el enlace. Devuelve el token UNA SOLA VEZ. */
export async function create(userId: string, projectId: string, expiresAt: Date | null) {
  await requireOwnedProject(userId, projectId)

  const token = randomBytes(TOKEN_BYTES).toString('base64url')
  const share = await shareRepository.regenerate(projectId, hashToken(token), expiresAt)

  return { token, createdAt: share.createdAt, expiresAt: share.expiresAt }
}

/** Estado del enlace para el dueño. Nunca devuelve ni el token ni su hash. */
export async function getStatus(userId: string, projectId: string) {
  await requireOwnedProject(userId, projectId)

  const share = await shareRepository.findLatestByProject(projectId)
  if (!share) {
    return { active: false, createdAt: null, expiresAt: null }
  }

  const notExpired = share.expiresAt === null || share.expiresAt.getTime() > Date.now()
  return {
    active: share.revokedAt === null && notExpired,
    createdAt: share.createdAt,
    expiresAt: share.expiresAt,
  }
}

/** Revoca el enlace del proyecto. No necesita saber si había uno activo. */
export async function revoke(userId: string, projectId: string) {
  await requireOwnedProject(userId, projectId)
  await shareRepository.revoke(projectId)
}

/**
 * Lectura pública. Token inexistente, revocado, vencido o sin planos da el
 * mismo 404, para no revelar en qué estado está el enlace.
 */
export async function getShared(token: string) {
  const share = await shareRepository.findActiveWithPlan(hashToken(token))
  const plan = share?.project.plans[0]
  if (!share || !plan) {
    throw notFound('Enlace no encontrado')
  }

  return {
    project: { name: share.project.name },
    plan,
  }
}
