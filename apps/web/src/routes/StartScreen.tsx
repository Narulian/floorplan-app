import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useProject, type ProjectTemplateId } from '../context/ProjectContext'
import { ApiError } from '../lib/api/httpClient'

export default function StartScreen() {
  const navigate = useNavigate()
  const { loadTemplate } = useProject()
  const [creatingTemplate, setCreatingTemplate] = useState<ProjectTemplateId | null>(null)
  const [createError, setCreateError] = useState<string | null>(null)

  const startWithTemplate = async (id: ProjectTemplateId) => {
    setCreatingTemplate(id)
    setCreateError(null)
    try {
      if (!await loadTemplate(id)) return
      navigate('/editor-2d', id === 'blank-canvas' ? { state: { startDrawing: true } } : undefined)
    } catch (error) {
      setCreateError(
        error instanceof ApiError
          ? error.message
          : 'No pudimos crear el proyecto. Inténtalo nuevamente.',
      )
    } finally {
      setCreatingTemplate(null)
    }
  }

  return (
    <main className="entry-page">
      <header className="entry-header">
        <Link to="/" className="brand"><span className="brand-mark">F</span><span>floorplan <b>studio</b></span></Link>
        <Link className="button button-secondary" to="/">Volver</Link>
      </header>
      <section className="start-content">
        <div className="entry-intro">
          <span className="eyebrow">TU PRÓXIMO PROYECTO</span>
          <h1>¿Cómo quieres<br /><em>empezar?</em></h1>
          <p>Elige una forma de llevar tu espacio al plano.</p>
        </div>
        {createError && <p className="auth-error-summary" role="alert">{createError}</p>}
        <div className="start-options">
          {([
            ['blank-canvas', '⌁', 'Canvas en blanco', 'Dibuja los muros y crea tu habitación desde cero.'],
            ['generic-home', '⌂', 'Hogar genérico', 'Explora una planta con cuatro habitaciones y mobiliario básico.'],
            ['studio-apartment', '▱', 'Departamento Estudio', 'Una planta compacta de 30 m² con cocina integrada y baño cerrado.'],
            ['two-bedroom-apartment', '▦', 'Departamento 2D + 2B', 'Una planta de 58,5 m² con dos dormitorios y dos baños.'],
          ] as const).map(([id, icon, title, description]) => (
            <button
              key={id}
              className={`entry-card ${id === 'blank-canvas' ? 'entry-card-start' : ''} start-option`}
              disabled={creatingTemplate !== null}
              onClick={() => void startWithTemplate(id)}
            >
              <span className="entry-card-icon" aria-hidden="true">{icon}</span>
              <span className="entry-card-copy">
                <strong>{creatingTemplate === id ? 'Creando proyecto…' : title}</strong>
                <small>{description}</small>
              </span>
              <span className="entry-card-arrow" aria-hidden="true">→</span>
            </button>
          ))}
        </div>
      </section>
    </main>
  )
}
