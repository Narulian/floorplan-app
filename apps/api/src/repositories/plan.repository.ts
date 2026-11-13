import type { Prisma } from '@prisma/client'
import { prisma } from '../lib/prisma.js'
import { planSummarySelect } from './selects.js'

/**
 * Capa de datos de planos. La pertenencia se resuelve con la cadena
 * plano → proyecto → usuario; nunca se consulta un plano sin ese filtro.
 */

/** Plano completo (incluye `data`) si pertenece al usuario, o `null`. */
export async function findOwned(planId: string, userId: string) {
  return prisma.plan.findFirst({
    where: { id: planId, project: { userId } },
    select: { ...planSummarySelect, data: true },
  })
}

/** Listado sin el contenido `data`, del más reciente al más antiguo. */
export async function listByProject(projectId: string) {
  return prisma.plan.findMany({
    where: { projectId },
    orderBy: { updatedAt: 'desc' },
    select: planSummarySelect,
  })
}

export async function create(projectId: string, name: string, data: Prisma.InputJsonValue) {
  return prisma.plan.create({
    data: { projectId, name, data },
    select: planSummarySelect,
  })
}

export async function update(
  planId: string,
  changes: { name?: string; data?: Prisma.InputJsonValue },
) {
  return prisma.plan.update({
    where: { id: planId },
    data: {
      ...(changes.name !== undefined ? { name: changes.name } : {}),
      ...(changes.data !== undefined ? { data: changes.data } : {}),
    },
    select: planSummarySelect,
  })
}

export async function deleteById(planId: string) {
  return prisma.plan.delete({ where: { id: planId } })
}
