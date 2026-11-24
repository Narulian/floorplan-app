import { lazy, Suspense, useEffect, useState } from 'react'
import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ProjectProvider } from './context/ProjectContext'
import { API_CONNECTION_RESTORED_EVENT } from './lib/api/httpClient'
import ProtectedRoute from './routes/ProtectedRoute'

const HomeScreen = lazy(() => import('./routes/HomeScreen'))
const StartScreen = lazy(() => import('./routes/StartScreen'))
const TutorialScreen = lazy(() => import('./routes/TutorialScreen'))
const LoginScreen = lazy(() => import('./routes/LoginScreen'))
const RegisterScreen = lazy(() => import('./routes/RegisterScreen'))
const Editor2DScreen = lazy(() => import('./routes/editor-2d/Editor2DScreen'))
const Editor3DScreen = lazy(() => import('./routes/editor-3d/Editor3DScreen'))
const SharedPlanScreen = lazy(() => import('./routes/SharedPlanScreen'))

function PrivateProviders() {
  return (
    <AuthProvider>
      <ProjectProvider>
        <Outlet />
      </ProjectProvider>
    </AuthProvider>
  )
}

function ConnectionRestoredNotice() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    let timeoutId: number | undefined
    const showNotice = () => {
      setVisible(true)
      if (timeoutId !== undefined) window.clearTimeout(timeoutId)
      timeoutId = window.setTimeout(() => setVisible(false), 5000)
    }

    window.addEventListener(API_CONNECTION_RESTORED_EVENT, showNotice)
    return () => {
      window.removeEventListener(API_CONNECTION_RESTORED_EVENT, showNotice)
      if (timeoutId !== undefined) window.clearTimeout(timeoutId)
    }
  }, [])

  if (!visible) return null
  return (
    <div className="connection-restored-notice" role="status" aria-live="polite">
      Conexión con el servicio restaurada correctamente.
    </div>
  )
}

export default function App() {
  return (
    <>
      <ConnectionRestoredNotice />
      <Suspense fallback={<main className="route-loading">Abriendo tu espacio…</main>}>
        <Routes>
          {/* Rutas públicas: sin AuthProvider ni ProjectProvider para no exigir sesión. */}
          <Route path="/ver/:token" element={<SharedPlanScreen />} />
          <Route path="/shared/:token" element={<SharedPlanScreen />} />
          <Route element={<PrivateProviders />}>
            <Route path="/login" element={<LoginScreen />} />
            <Route path="/register" element={<RegisterScreen />} />
            <Route path="/tutorial" element={<TutorialScreen />} />
            <Route path="/" element={<ProtectedRoute><HomeScreen /></ProtectedRoute>} />
            <Route path="/empezar" element={<ProtectedRoute><StartScreen /></ProtectedRoute>} />
            <Route path="/editor-2d" element={<ProtectedRoute><Editor2DScreen /></ProtectedRoute>} />
            <Route path="/editor-3d" element={<ProtectedRoute><Editor3DScreen /></ProtectedRoute>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </Suspense>
    </>
  )
}
