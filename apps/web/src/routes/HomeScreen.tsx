import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useProject } from '../context/ProjectContext'

export default function HomeScreen() {
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const { projects, openProject, deleteProjectById, duplicateProjectAsFloorTwo } = useProject()
  const [logoutError, setLogoutError] = useState<string | null>(null)

  async function handleLogout() {
    setLogoutError(null)
    try {
      await logout()
    } catch {
      setLogoutError('No pudimos cerrar la sesión. Inténtalo nuevamente.')
    }
  }

  return (
    <main className="entry-page">
      <header className="entry-header">
        <Link to="/" className="brand"><span className="brand-mark">F</span><span>floorplan <b>studio</b></span></Link>
        <div className="home-account">
          <span className="welcome-kicker">{user?.displayName ?? 'DISEÑA A TU MANERA'}</span>
          <button type="button" className="button button-secondary" onClick={() => void handleLogout()}>
            Cerrar sesión
          </button>
        </div>
      </header>
      <section className="entry-content">
        {logoutError && <p className="auth-error-summary" role="alert">{logoutError}</p>}
        <div className="entry-intro">
          <span className="eyebrow">TU ESPACIO, A TU MEDIDA</span>
          <h1>Imagina tu hogar.<br /><em>Hazlo realidad.</em></h1>
          <p>Diseña, organiza y recorre tus espacios con herramientas simples y una vista 3D que te ayuda a decidir.</p>
        </div>

        {projects.length > 0 && (
          <div className="projects-section">
            <div className="section-heading">Mis proyectos guardados</div>
            <div className="projects-grid">
              {projects.map((p) => (
                <div key={p.id} className="project-card">
                  <div className="project-card-body">
                    <strong className="project-card-name">{p.name}</strong>
                    <small className="project-card-date">{new Date(p.savedAt).toLocaleString()}</small>
                  </div>
                  <div className="project-card-actions">
                    <button type="button" className="button button-primary" onClick={() => { openProject(p.id); navigate('/editor-2d') }}>Abrir</button>
                    <button type="button" className="button button-secondary" onClick={() => duplicateProjectAsFloorTwo(p.id)}>Duplicar como Piso 2</button>
                    <button type="button" className="button button-secondary" onClick={() => deleteProjectById(p.id)}>Eliminar</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="entry-cards">
          <Link className="entry-card entry-card-tutorial" to="/tutorial">
            <span className="entry-card-icon" aria-hidden="true">▤</span>
            <span className="entry-card-copy">
              <strong>Tutorial</strong>
              <small>Conoce cómo diseñar y explorar tu espacio.</small>
            </span>
            <span className="entry-card-arrow" aria-hidden="true">→</span>
          </Link>
          <Link className="entry-card entry-card-start" to="/empezar">
            <span className="entry-card-icon" aria-hidden="true">✳</span>
            <span className="entry-card-copy">
              <strong>Empezar</strong>
              <small>Empieza en blanco o explora un hogar genérico.</small>
            </span>
            <span className="entry-card-arrow" aria-hidden="true">→</span>
          </Link>
        </div>
      </section>
      <footer className="entry-footer"><span>FLOORPLAN STUDIO</span><span>Diseña con confianza, desde el primer trazo.</span></footer>
    </main>
  )
}