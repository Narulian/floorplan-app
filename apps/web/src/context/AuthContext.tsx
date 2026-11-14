import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ApiError } from '../lib/api/httpClient'
import {
  getCurrentUser,
  login as loginRequest,
  logout as logoutRequest,
  register as registerRequest,
  type AuthUser,
} from '../lib/api/authApi'

export type AuthStatus = 'cargando' | 'autenticado' | 'anonimo' | 'error'

interface AuthContextValue {
  status: AuthStatus
  user: AuthUser | null
  errorMessage: string | null
  notice: string | null
  clearNotice: () => void
  retry: () => Promise<void>
  register: (input: { email: string; password: string; displayName: string }) => Promise<void>
  login: (input: { email: string; password: string }) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)
const TEST_MODE = import.meta.env.DEV && import.meta.env.VITE_AUTH_MODE === 'test'
const TEST_USER: AuthUser = {
  id: 'local-test-user',
  email: 'demo@floorplan.local',
  displayName: 'Usuario de prueba',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

function createTestUser(email: string, displayName: string): AuthUser {
  const now = new Date().toISOString()
  return {
    id: 'local-test-user',
    email,
    displayName,
    createdAt: now,
    updatedAt: now,
  }
}

function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message
  return 'No pudimos comprobar tu sesión. Inténtalo nuevamente.'
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>(TEST_MODE ? 'autenticado' : 'cargando')
  const [user, setUser] = useState<AuthUser | null>(TEST_MODE ? TEST_USER : null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const navigate = useNavigate()
  const location = useLocation()

  const retry = useCallback(async () => {
    if (TEST_MODE) {
      setUser(TEST_USER)
      setError(null)
      setStatus('autenticado')
      return
    }

    setStatus('cargando')
    setError(null)
    try {
      const currentUser = await getCurrentUser()
      setUser(currentUser)
      setStatus('autenticado')
    } catch (cause) {
      setUser(null)
      if (cause instanceof ApiError && cause.status === 401) {
        setStatus('anonimo')
      } else {
        setError(errorMessage(cause))
        setStatus('error')
      }
    }
  }, [])

  useEffect(() => {
    void retry()
  }, [retry])

  useEffect(() => {
    const handleExpiredSession = () => {
      setUser(null)
      setError(null)
      setNotice('Tu sesión expiró. Vuelve a ingresar.')
      setStatus('anonimo')
      const from = `${location.pathname}${location.search}${location.hash}`
      navigate('/login', { replace: true, state: { from } })
    }
    window.addEventListener('floorplan:auth-expired', handleExpiredSession)
    return () => window.removeEventListener('floorplan:auth-expired', handleExpiredSession)
  }, [location, navigate])

  const login = useCallback(async (input: { email: string; password: string }) => {
    setNotice(null)
    if (TEST_MODE) {
      setUser(createTestUser(input.email, TEST_USER.displayName))
      setError(null)
      setStatus('autenticado')
      return
    }

    const currentUser = await loginRequest(input)
    setUser(currentUser)
    setError(null)
    setStatus('autenticado')
  }, [])

  const register = useCallback(
    async (input: { email: string; password: string; displayName: string }) => {
      setNotice(null)
      if (TEST_MODE) {
        setUser(createTestUser(input.email, input.displayName))
        setError(null)
        setStatus('autenticado')
        return
      }

      const currentUser = await registerRequest(input)
      setUser(currentUser)
      setError(null)
      setStatus('autenticado')
    },
    [],
  )

  const logout = useCallback(async () => {
    if (TEST_MODE) {
      setUser(null)
      setError(null)
      setStatus('anonimo')
      return
    }

    await logoutRequest()
    setUser(null)
    setError(null)
    setStatus('anonimo')
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      errorMessage: error,
      notice,
      clearNotice: () => setNotice(null),
      retry,
      register,
      login,
      logout,
    }),
    [error, login, logout, notice, register, retry, status, user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth debe usarse dentro de AuthProvider')
  return context
}
