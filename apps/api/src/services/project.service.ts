import { notFound } from '../lib/errors.js'
import * as projectRepository from '../repositories/project.repository.js'

/**
 * Reglas de negocio de proyectos. Toda operación sobre un proyecto exige que
 * pertenezca al usuario; si no, se responde 404 (no 403) para no revelar que
 * el recurso existe.
 */

export async function list(userId: string) {
  return projectRepository.listByUser(userId)
}

export async function create(userId: string, name: string) {
  return projectRepository.create(userId, name)
}

export async function get(userId: string, projectId: string) {
  const project = await projectRepository.findOwnedWithPlans(projectId, userId)
  if (!project) {
    throw notFound('Proyecto no encontrado')
  }
  return project
}

export async function rename(userId: string, projectId: string, name: string) {
  await requireOwned(userId, projectId)
  return projectRepository.updateName(projectId, name)
}

export async function remove(userId: string, projectId: string) {
  await requireOwned(userId, projectId)
  await projectRepository.deleteById(projectId)
}

/** Lanza 404 si el proyecto no existe o pertenece a otro usuario. */
export async function requireOwned(userId: string, projectId: string) {
  const project = await projectRepository.findOwned(projectId, userId)
  if (!project) {
    throw notFound('Proyecto no encontrado')
  }
  return project
}
