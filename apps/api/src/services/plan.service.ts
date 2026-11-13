import type { Prisma } from '@prisma/client'
import { notFound } from '../lib/errors.js'
import * as planRepository from '../repositories/plan.repository.js'
import { requireOwned as requireOwnedProject } from './project.service.js'

/**
 * Reglas de negocio de planos. Los planos cuelgan de un proyecto, así que cada
 * operación valida primero que el proyecto pertenezca al usuario (404 si no) y
 * después que el plano pertenezca a ese proyecto.
 */

export async function list(userId: string, projectId: string) {
  await requireOwnedProject(userId, projectId)
  return planRepository.listByProject(projectId)
}

export async function create(
  userId: string,
  projectId: string,
  input: { name: string; data: Prisma.InputJsonValue },
) {
  await requireOwnedProject(userId, projectId)
  return planRepository.create(projectId, input.name, input.data)
}

export async function get(userId: string, planId: string) {
  return requireOwned(userId, planId)
}

export async function update(
  userId: string,
  planId: string,
  changes: { name?: string; data?: Prisma.InputJsonValue },
) {
  await requireOwned(userId, planId)
  return planRepository.update(planId, changes)
}

export async function remove(userId: string, planId: string) {
  await requireOwned(userId, planId)
  await planRepository.deleteById(planId)
}

/** Lanza 404 si el plano no existe o pertenece a otro usuario. */
async function requireOwned(userId: string, planId: string) {
  const plan = await planRepository.findOwned(planId, userId)
  if (!plan) {
    throw notFound('Plano no encontrado')
  }
  return plan
}
