import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Por defecto se usa la API local (puerto 7071). Si no hay MySQL accesible,
// VITE_API_PROXY_TARGET permite apuntar el proxy /api al origen desplegado,
// que sí tiene base de datos, sin exponer credenciales en el cliente.
const apiProxyTarget = process.env.VITE_API_PROXY_TARGET || 'http://localhost:7071'

/**
 * El backend desplegado fija `Domain=<origen Azure>` y `Secure` en la cookie
 * de sesión. Detrás del proxy de Vite, ese dominio no coincide con
 * `localhost` y `Secure` impide enviarla por HTTP, así que el navegador la
 * descarta. En desarrollo local se eliminan ambos atributos: la cookie queda
 * ligada al host que ve el navegador y la sesión funciona sin HTTPS.
 */
function adaptSessionCookie(headers: Record<string, unknown>) {
  const cookies = headers['set-cookie']
  if (!cookies) return
  headers['set-cookie'] = (Array.isArray(cookies) ? cookies : [cookies]).map((value) =>
    String(value)
      .replace(/;\s*domain=[^;]*/i, '')
      .replace(/;\s*secure\b/i, ''),
  )
}

export default defineConfig({
  plugins: [react()],
  // La web usa el código fuente del paquete compartido; la API usa su build JS.
  resolve: { conditions: ['source'] },
  // El .env compartido vive en la raíz del monorepo (incluye VITE_API_BASE_URL).
  envDir: '../../',
  server: {
    proxy: {
      '/api': {
        target: apiProxyTarget,
        changeOrigin: true,
        configure: (proxy) => {
          let connectionFailed = false

          proxy.on('error', () => {
            connectionFailed = true
          })
          proxy.on('proxyRes', (proxyRes) => {
            adaptSessionCookie(proxyRes.headers)
            if (connectionFailed) {
              connectionFailed = false
              console.log('[proxy] Conexion con el backend restaurada correctamente.')
            }
          })
        },
      },
    },
  },
})
