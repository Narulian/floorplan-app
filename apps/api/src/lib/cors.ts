import type { HttpRequest } from '@azure/functions'

/**
 * Orígenes permitidos para el cliente web. Se configuran con `CORS_ORIGINS`
 * (lista separada por comas). El valor por defecto cubre el servidor de
 * desarrollo de Vite en localhost.
 */
const DEFAULT_ORIGINS = ['http://localhost:5173', 'http://127.0.0.1:5173']

function allowedOrigins(): string[] {
  const configured = process.env.CORS_ORIGINS
  if (!configured) {
    return DEFAULT_ORIGINS
  }
  return configured
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin !== '')
}

/**
 * Devuelve las cabeceras CORS para el origen de la petición. Se responde con el
 * origen exacto (no `*`) porque la sesión viaja en cookie y el navegador exige
 * `Access-Control-Allow-Credentials` junto a un origen explícito.
 */
export function corsHeaders(request: HttpRequest): Record<string, string> {
  const origin = request.headers.get('origin')
  if (!origin || !allowedOrigins().includes(origin)) {
    return {}
  }
  return {
    'access-control-allow-origin': origin,
    'access-control-allow-credentials': 'true',
    'access-control-allow-methods': 'GET,POST,PATCH,DELETE,OPTIONS',
    'access-control-allow-headers': 'content-type',
    'access-control-max-age': '86400',
    vary: 'origin',
  }
}
