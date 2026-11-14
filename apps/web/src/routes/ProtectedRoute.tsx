import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import type { ReactNode } from 'react'
import ErrorState from '../components/states/ErrorState'
import LoadingState from '../components/states/LoadingState'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ children }: { children: ReactNode }) {
  const { status, errorMessage, retry } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  if (status === 'cargando') return <LoadingState message="Comprobando tu sesión…" />
  if (status === 'error') {
    return (
      <ErrorState
        message="No pudimos comprobar tu sesión."
        cause={errorMessage ?? undefined}
        onRetry={() => void retry()}
        onLogin={() => navigate('/login', { replace: true, state: { from: location.pathname } })}
      />
    )
  }
  if (status === 'anonimo') {
    const from = `${location.pathname}${location.search}${location.hash}`
    return <Navigate to="/login" replace state={{ from }} />
  }
  return children
}
