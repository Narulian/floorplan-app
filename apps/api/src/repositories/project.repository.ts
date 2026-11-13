import { prisma } from '../lib/prisma.js'
import { planSummarySelect, projectSummarySelect } from './selects.js'

/**
 * Capa de datos de proyectos. Devuelve `null` cuando el proyecto no existe o
 * pertenece a otro usuario; la decisión de responder 404 vive en el servicio.
 */

/** Proyectos del usuario, con el conteo de planos, del más reciente al más antiguo. */
export async function listByUser(userId: string) {
  return prisma.project.findMany({
    where: { userId },
    orderBy: { updatedAt: 'desc' },
    select: { ...projectSummarySelect, _count: { select: { plans: true } } },
  })
}

/** Proyecto del usuario indicado, o `null`. */
export async function findOwned(projectId: string, userId: string) {
  return prisma.project.findFirst({
    where: { id: projectId, userId },
    select: projectSummarySelect,
  })
}

/** Proyecto del usuario con su lista de planos, o `null`. */
export async function findOwnedWithPlans(projectId: string, userId: string) {
  return prisma.project.findFirst({
    where: { id: projectId, userId },
    select: {
      ...projectSummarySelect,
      plans: { orderBy: { updatedAt: 'desc' }, select: planSummarySelect },
    },
  })
}

export async function create(userId: string, name: string) {
  return prisma.project.create({
    data: { userId, name },
    select: projectSummarySelect,
  })
}

export async function updateName(projectId: string, name: string) {
  return prisma.project.update({
    where: { id: projectId },
    data: { name },
    select: projectSummarySelect,
  })
}

/** Las relaciones en cascada del esquema eliminan también sus planos. */
export async function deleteById(projectId: string) {
  return prisma.project.delete({ where: { id: projectId } })
}
