import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import OnboardingScreen from './routes/onboarding/OnboardingScreen'
import { ProjectProvider } from './context/ProjectContext'

const Editor2DScreen = lazy(() => import('./routes/editor-2d/Editor2DScreen'))
const Editor3DScreen = lazy(() => import('./routes/editor-3d/Editor3DScreen'))

export default function App() {
  return (
    <ProjectProvider>
      <Suspense fallback={<main className="route-loading">Abriendo tu espacio…</main>}>
        <Routes>
          <Route path="/" element={<OnboardingScreen />} />
          <Route path="/editor-2d" element={<Editor2DScreen />} />
          <Route path="/editor-3d" element={<Editor3DScreen />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </ProjectProvider>
  )
}
