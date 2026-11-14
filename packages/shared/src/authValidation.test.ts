import { describe, expect, it } from 'vitest'
import {
  validateDisplayName,
  validateEmail,
  validateName,
  validatePassword,
} from './authValidation'

describe('validación de autenticación', () => {
  it('valida correo tras recortar espacios y permite mayúsculas', () => {
    expect(validateEmail('  Persona@ejemplo.cl  ')).toBeNull()
    expect(validateEmail(`${'a'.repeat(179)}@example.com`)).toBeNull()
    expect(validateEmail('no-es-un-correo')).toContain('dirección de correo')
    expect(validateEmail(`a${'b'.repeat(187)}@x.cl`)).toContain('191 caracteres')
  })

  it('aplica los límites de contraseña del servidor', () => {
    expect(validatePassword('1234567')).toContain('al menos 8')
    expect(validatePassword('12345678')).toBeNull()
    expect(validatePassword('x'.repeat(72))).toBeNull()
    expect(validatePassword('x'.repeat(73))).toContain('superar los 72')
  })

  it('valida el nombre de usuario recortado entre 2 y 80 caracteres', () => {
    expect(validateDisplayName(' A ')).toContain('al menos 2')
    expect(validateDisplayName(' Ana ')).toBeNull()
    expect(validateDisplayName('x'.repeat(80))).toBeNull()
    expect(validateDisplayName('x'.repeat(81))).toContain('80 caracteres')
  })

  it('valida nombres de proyecto y plano entre 1 y 120 caracteres', () => {
    expect(validateName('  ')).toContain('nombre')
    expect(validateName(' Casa ')).toBeNull()
    expect(validateName('x'.repeat(120))).toBeNull()
    expect(validateName('x'.repeat(121))).toContain('120 caracteres')
  })
})
