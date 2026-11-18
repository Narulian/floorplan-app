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

/** Estado del enlace para el dueño; nunca incluye el hash ni el token. */
export const shareSummarySelect = {
  id: true,
  createdAt: true,
  expiresAt: true,
  revokedAt: true,
} as const

/** Proyecciones públicas: solo lo que el visitante del enlace necesita ver. */
export const sharedProjectSelect = {
  name: true,
} as const

export const sharedPlanSelect = {
  name: true,
  data: true,
  updatedAt: true,
} as const
