/**
 * Proyecciones compartidas por la capa de datos. Definen qué columnas salen de
 * la base hacia las capas superiores; `passwordHash` nunca forma parte de
 * `publicUserSelect`.
 */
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
