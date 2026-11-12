import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as { __floorplanPrisma?: PrismaClient }

/**
 * Una sola instancia de Prisma Client por proceso: en Azure Functions el worker
 * reutiliza el proceso entre invocaciones y crear un cliente por petición agota
 * las conexiones del servidor MySQL.
 */
export const prisma: PrismaClient = globalForPrisma.__floorplanPrisma ?? new PrismaClient()

if (!globalForPrisma.__floorplanPrisma) {
  globalForPrisma.__floorplanPrisma = prisma
}
