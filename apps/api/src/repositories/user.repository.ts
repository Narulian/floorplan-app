import { prisma } from '../lib/prisma.js'
import { publicUserSelect } from './selects.js'

/** Capa de datos de usuarios. No conoce HTTP ni reglas de negocio. */

export async function create(data: {
  email: string
  passwordHash: string
  displayName: string
}) {
  return prisma.user.create({ data, select: publicUserSelect })
}

/** Incluye `passwordHash` solo para verificar credenciales en el servicio de autenticación. */
export async function findByEmail(email: string) {
  return prisma.user.findUnique({
    where: { email },
    select: { ...publicUserSelect, passwordHash: true },
  })
}

export async function findById(id: string) {
  return prisma.user.findUnique({ where: { id }, select: publicUserSelect })
}
