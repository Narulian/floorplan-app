import { Prisma } from '@prisma/client'
import { conflict, HttpError, unauthorized } from '../lib/errors.js'
import { hashPassword, verifyPassword } from '../lib/session.js'
import * as userRepository from '../repositories/user.repository.js'

/**
 * Reglas de negocio de autenticación. No conoce peticiones, respuestas ni
 * cookies: recibe datos ya validados y devuelve el usuario público.
 */

const INVALID_CREDENTIALS = 'Correo o contraseña incorrectos'

export async function register(input: {
  email: string
  password: string
  displayName: string
}) {
  const passwordHash = await hashPassword(input.password)
  try {
    return await userRepository.create({
      email: input.email,
      passwordHash,
      displayName: input.displayName,
    })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw conflict('Ya existe una cuenta con ese correo electrónico')
    }
    throw error
  }
}

/** Verifica las credenciales y devuelve el usuario sin `passwordHash`. */
export async function authenticate(input: { email: string; password: string }) {
  const record = await userRepository.findByEmail(input.email)
  if (!record) {
    throw new HttpError(401, INVALID_CREDENTIALS)
  }
  if (!(await verifyPassword(input.password, record.passwordHash))) {
    throw new HttpError(401, INVALID_CREDENTIALS)
  }
  const { passwordHash: _passwordHash, ...user } = record
  return user
}

export async function getById(userId: string) {
  const user = await userRepository.findById(userId)
  if (!user) {
    throw unauthorized()
  }
  return user
}
