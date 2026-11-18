import { app } from '@azure/functions'
import { emptyResponse, handle } from '../lib/http.js'

/**
 * Respuesta al preflight CORS (OPTIONS) de cualquier ruta de negocio. No
 * ejecuta lógica: `handle` agrega las cabeceras del origen si está permitido.
 */
app.http('corsPreflight', {
  methods: ['OPTIONS'],
  authLevel: 'anonymous',
  route: 'v1/{*rest}',
  handler: handle(async () => emptyResponse(204)),
})
