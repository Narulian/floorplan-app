/**
 * Error con un código HTTP asociado. Los manejadores lo traducen a una respuesta
 * JSON sin exponer detalles internos.
 */
export class HttpError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'HttpError'
    this.status = status
  }
}

export const badRequest = (message: string): HttpError => new HttpError(400, message)

export const unauthorized = (): HttpError =>
  new HttpError(401, 'Debes iniciar sesión para acceder a este recurso')

export const forbidden = (): HttpError =>
  new HttpError(403, 'No tienes permiso para realizar esta acción')

export const notFound = (message = 'Recurso no encontrado'): HttpError => new HttpError(404, message)

export const conflict = (message: string): HttpError => new HttpError(409, message)

export const tooLarge = (message: string): HttpError => new HttpError(413, message)
