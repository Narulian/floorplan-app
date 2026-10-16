import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { ProjectProvider } from './context/ProjectContext'

const HomeScreen = lazy(() => import('./routes/HomeScreen'))
const StartScreen = lazy(() => import('./routes/StartScreen'))
const TutorialScreen = lazy(() => import('./routes/TutorialScreen'))
const Editor2DScreen = lazy(() => import('./routes/editor-2d/Editor2DScreen'))
const Editor3DScreen = lazy(() => import('./routes/editor-3d/Editor3DScreen'))

export default function App() {
  return (
    <ProjectProvider>
      <Suspense fallback={<main className="route-loading">Abriendo tu espacio…</main>}>
        <Routes>
          <Route path="/" element={<HomeScreen />} />
          <Route path="/tutorial" element={<TutorialScreen />} />
          <Route path="/empezar" element={<StartScreen />} />
          <Route path="/editor-2d" element={<Editor2DScreen />} />
          <Route path="/editor-3d" element={<Editor3DScreen />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </ProjectProvider>
  )
}
