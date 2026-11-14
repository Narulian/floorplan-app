const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const EMAIL_MAX_LENGTH = 191
const PASSWORD_MIN_LENGTH = 8
const PASSWORD_MAX_LENGTH = 72

export type FormFieldErrors = Partial<Record<'email' | 'password' | 'displayName' | 'name', string>>

export function validateEmail(value: string): string | null {
  const email = value.trim()
  if (email.length === 0) return 'Ingresa tu correo electrónico.'
  if (email.length > EMAIL_MAX_LENGTH) {
    return `El correo electrónico no puede superar los ${EMAIL_MAX_LENGTH} caracteres.`
  }
  if (!EMAIL_PATTERN.test(email.toLowerCase())) {
    return 'Ingresa una dirección de correo electrónico válida.'
  }
  return null
}

export function validatePassword(value: string): string | null {
  if (value.length < PASSWORD_MIN_LENGTH) {
    return `La contraseña debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres.`
  }
  if (value.length > PASSWORD_MAX_LENGTH) {
    return `La contraseña no puede superar los ${PASSWORD_MAX_LENGTH} caracteres.`
  }
  return null
}

export function validateDisplayName(value: string): string | null {
  const displayName = value.trim()
  if (displayName.length < 2) return 'Tu nombre debe tener al menos 2 caracteres.'
  if (displayName.length > 80) return 'Tu nombre no puede superar los 80 caracteres.'
  return null
}

export function validateName(value: string): string | null {
  const name = value.trim()
  if (name.length < 1) return 'Ingresa un nombre.'
  if (name.length > 120) return 'El nombre no puede superar los 120 caracteres.'
  return null
}
