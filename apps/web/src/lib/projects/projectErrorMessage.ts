import { ApiError } from '../api/httpClient'

export function projectErrorMessage(error: unknown, operation: string): string {
  if (error instanceof ApiError) {
    if (error.status === 404) return 'Este proyecto ya no existe.'
    if (error.status === 0) return error.message
    if ([400, 409, 413].includes(error.status)) return error.message
  }
  return `No pudimos ${operation}. Inténtalo nuevamente.`
}
