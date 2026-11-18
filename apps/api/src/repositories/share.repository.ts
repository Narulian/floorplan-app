import type { Prisma } from '@prisma/client'
import { prisma } from '../lib/prisma.js'
import { sharedPlanSelect, sharedProjectSelect, shareSummarySelect } from './selects.js'

/**
 * Capa de datos de enlaces compartidos. Aquí vive TODO el acceso a Prisma de
 * esta feature: filtros por hash, expiración, revocación y cascada del proyecto.
 */

/** Un enlace es activo si no está revocado y no ha vencido. */
function activeWhere(tokenHash: string, now: Date): Prisma.ShareLinkWhereInput {
  return {
    tokenHash,
    revokedAt: null,
    OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
  }
}

/** Proyecto y plano más reciente de un enlace activo, o `null`. */
export async function findActiveWithPlan(tokenHash: string) {
  return prisma.shareLink.findFirst({
    where: activeWhere(tokenHash, new Date()),
    select: {
      project: {
        select: {
          ...sharedProjectSelect,
          plans: {
            orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
            take: 1,
            select: sharedPlanSelect,
          },
        },
      },
    },
  })
}

/** Enlace más reciente del proyecto, activo o no; sirve para el estado. */
export async function findLatestByProject(projectId: string) {
  return prisma.shareLink.findFirst({
    where: { projectId },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    select: shareSummarySelect,
  })
}

/**
 * Regenera en una sola transacción: revoca los enlaces anteriores del proyecto
 * y crea el nuevo. Así no queda más de un enlace utilizable a la vez.
 */
export async function regenerate(projectId: string, tokenHash: string, expiresAt: Date | null) {
  return prisma.$transaction(async (tx) => {
    await tx.shareLink.updateMany({
      where: { projectId, revokedAt: null },
      data: { revokedAt: new Date() },
    })
    return tx.shareLink.create({
      data: { projectId, tokenHash, expiresAt },
      select: shareSummarySelect,
    })
  })
}

/** Revoca todos los enlaces activos del proyecto. Idempotente. */
export async function revoke(projectId: string) {
  await prisma.shareLink.updateMany({
    where: { projectId, revokedAt: null },
    data: { revokedAt: new Date() },
  })
}
