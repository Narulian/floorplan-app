// Borra los usuarios ficticios creados por scripts/api-smoke.ps1.
// La cascada de Prisma elimina también sus proyectos, planos y enlaces.
// Se ejecuta desde apps/api: node scripts/cleanup-test-users.mjs
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { PrismaClient } from '@prisma/client'

const here = path.dirname(fileURLToPath(import.meta.url))
const envPath = path.resolve(here, '..', '.env')
if (fs.existsSync(envPath)) {
  const envText = fs.readFileSync(envPath, 'utf8')
  const match = envText.match(/^DATABASE_URL="?([^"\r\n]+)"?$/m)
  if (match) process.env.DATABASE_URL = match[1]
}

const prisma = new PrismaClient()
const where = { email: { endsWith: '@fsuni.test' } }

try {
  const before = await prisma.user.findMany({ where, select: { id: true, email: true } })
  const deleted = await prisma.user.deleteMany({ where })
  const counts = {
    users: await prisma.user.count(),
    projects: await prisma.project.count(),
    plans: await prisma.plan.count(),
    shareLinks: await prisma.shareLink.count(),
  }
  console.log(JSON.stringify({ deleted, usersDeleted: deleted.count, counts }, null, 2))
} finally {
  await prisma.$disconnect()
}
