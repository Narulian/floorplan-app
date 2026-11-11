import { Navigate } from 'react-router-dom'

export default function TutorialScreen() {
  return <Navigate to="/editor-2d" replace state={{ showOnboarding: true }} />
}
