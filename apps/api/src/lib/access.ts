import { notFound } from './errors.js'
import { prisma } from './prisma.js'

/** Campos de usuario que se pueden devolver al cliente (nunca `passwordHash`). */
export const publicUserSelect = {
  id: true,
  email: true,
  displayName: true,
  createdAt: true,
  updatedAt: true,
} as const

export const projectSummarySelect = {
  id: true,
  name: true,
  createdAt: true,
  updatedAt: true,
} as const

export const planSummarySelect = {
  id: true,
  name: true,
  projectId: true,
  createdAt: true,
  updatedAt: true,
} as const

/**
 * Busca un proyecto del usuario autenticado. Si pertenece a otro usuario se
 * responde 404 (no 403) para no revelar que el recurso existe.
 */
export async function findOwnedProject(projectId: string, userId: string) {
  const project = await prisma.project.findFirst({
    where: { id: projectId, userId },
    select: projectSummarySelect,
  })
  if (!project) {
    throw notFound('Proyecto no encontrado')
  }
  return project
}

/** Igual que `findOwnedProject`, pero para un plano y validando la cadena proyecto → usuario. */
export async function findOwnedPlan(planId: string, userId: string) {
  const plan = await prisma.plan.findFirst({
    where: { id: planId, project: { userId } },
    select: { ...planSummarySelect, data: true },
  })
  if (!plan) {
    throw notFound('Plano no encontrado')
  }
  return plan
}
