/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly DEV: boolean
  readonly VITE_API_BASE_URL: string
  readonly VITE_AUTH_MODE?: string
}
