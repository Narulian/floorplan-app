import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { validateName } from '@floorplan/shared'
import ErrorState from '../components/states/ErrorState'
import LoadingState from '../components/states/LoadingState'
import ShareModal from '../components/ShareModal'
import { useAuth } from '../context/AuthContext'
import { useProject, type LocalImportResult } from '../context/ProjectContext'
import EmptyState from '../components/states/EmptyState'
import { projectErrorMessage } from '../lib/projects/projectErrorMessage'
import { isLocalTestMode } from '../lib/projects/projectRepositories'

export default function HomeScreen() {
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const {
    projects,
    projectsStatus,
    projectsError,
    refreshProjects,
    openProject,
    deleteProjectById,
    duplicateProjectAsFloorTwo,
    renameProjectById,
    localProjects,
    isImportingProjects,
    importLocalProjects,
    removeImportedLocalProjects,
  } = useProject()
  const [logoutError, setLogoutError] = useState<string | null>(null)
  const [operationError, setOperationError] = useState<string | null>(null)
  const [busyAction, setBusyAction] = useState<string | null>(null)
  const [openErrorId, setOpenErrorId] = useState<string | null>(null)
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [renamingValue, setRenamingValue] = useState('')
  const [nameError, setNameError] = useState<string | null>(null)
  const [importResults, setImportResults] = useState<LocalImportResult[] | null>(null)
  const [sharingProject, setSharingProject] = useState<{ id: string; name: string } | null>(null)

  async function handleLogout() {
    setLogoutError(null)
    try {
      await logout()
    } catch {
      setLogoutError('No pudimos cerrar la sesión. Inténtalo nuevamente.')
    }
  }

  async function handleOpen(id: string) {
    setBusyAction(`open:${id}`)
    setOpenErrorId(null)
    setOperationError(null)
    try {
      const opened = await openProject(id)
      if (opened) navigate('/editor-2d')
    } catch (error) {
      setOpenErrorId(id)
      setOperationError(projectErrorMessage(error, 'completar la operación'))
    } finally {
      setBusyAction(null)
    }
  }

  async function handleDelete(id: string, name: string) {
    if (!window.confirm(`¿Eliminar "${name}" y sus planos? Esta acción no se puede deshacer.`)) return
    setBusyAction(`delete:${id}`)
    setOperationError(null)
    try {
      await deleteProjectById(id)
    } catch (error) {
      setOperationError(projectErrorMessage(error, 'eliminar el proyecto'))
    } finally {
      setBusyAction(null)
    }
  }

  async function handleDuplicate(id: string) {
    setBusyAction(`duplicate:${id}`)
    setOperationError(null)
    try {
      await duplicateProjectAsFloorTwo(id)
    } catch (error) {
      setOperationError(projectErrorMessage(error, 'duplicar el proyecto'))
    } finally {
      setBusyAction(null)
    }
  }

  function beginRename(id: string, name: string) {
    setRenamingId(id)
    setRenamingValue(name)
    setNameError(null)
    setOperationError(null)
  }

  async function handleRename(id: string) {
    const validationError = validateName(renamingValue)
    if (validationError) {
      setNameError(validationError)
      return
    }
    setBusyAction(`rename:${id}`)
    setOperationError(null)
    setNameError(null)
    try {
      await renameProjectById(id, renamingValue)
      setRenamingId(null)
    } catch (error) {
      setOperationError(projectErrorMessage(error, 'renombrar el proyecto'))
    } finally {
      setBusyAction(null)
    }
  }

  async function handleImport() {
    const alreadyImported = new Set(
      importResults?.filter((result) => result.success).map((result) => result.localId) ?? [],
    )
    const retryIds = importResults
      ? importResults.filter((result) => !result.success).map((result) => result.localId)
      : undefined
    const results = await importLocalProjects(retryIds)
    const combinedResults = [
      ...(importResults ?? []).filter((result) => result.success),
      ...results,
    ]
    setImportResults(combinedResults)
    const successfulIds = combinedResults
      .filter((result) => result.success && !alreadyImported.has(result.localId))
      .map((result) => result.localId)
    if (successfulIds.length > 0 && window.confirm(
      `Se importaron ${successfulIds.length} proyecto(s). ¿Eliminar ahora esas copias locales? Los proyectos que fallaron se conservarán.`,
    )) {
      removeImportedLocalProjects(successfulIds)
    }
  }

  function handleRemoveImportedCopies() {
    const importedIds = importResults
      ?.filter((result) => result.success && localProjects.some((project) => project.id === result.localId))
      .map((result) => result.localId) ?? []
    if (importedIds.length === 0) return
    if (window.confirm(`¿Eliminar las ${importedIds.length} copias locales que ya se importaron?`)) {
      removeImportedLocalProjects(importedIds)
    }
  }

  const isBusy = busyAction !== null
  const hasFailedImports = importResults?.some((result) => !result.success) ?? false
  const hasImportedLocalCopies = importResults?.some(
    (result) => result.success && localProjects.some((project) => project.id === result.localId),
  ) ?? false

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

        {localProjects.length > 0 && (
          <aside className="local-projects-notice">
            <p>Tienes proyectos guardados solo en este navegador.</p>
            <button type="button" className="button button-secondary" disabled={isImportingProjects || isBusy || (Boolean(importResults) && !hasFailedImports)} onClick={() => void handleImport()}>
              {isImportingProjects ? 'Importando…' : hasFailedImports ? 'Reintentar proyectos fallidos' : importResults ? 'Importación completa' : 'Importar a mi cuenta'}
            </button>
            {hasImportedLocalCopies && (
              <button type="button" className="button button-secondary" disabled={isImportingProjects || isBusy} onClick={handleRemoveImportedCopies}>
                Eliminar copias ya importadas
              </button>
            )}
            {importResults && (
              <ul className="local-import-results" aria-live="polite">
                {importResults.map((result) => (
                  <li key={result.localId} className={result.success ? 'import-success' : 'import-failure'}>
                    <strong>{result.name}:</strong> {result.message}
                  </li>
                ))}
              </ul>
            )}
          </aside>
        )}

        {operationError && <p className="auth-error-summary" role="alert">{operationError}</p>}
        {projectsStatus === 'cargando' && <LoadingState message="Cargando tus proyectos…" />}
        {projectsStatus === 'error' && (
          <ErrorState
            message="No pudimos cargar tus proyectos."
            cause={projectsError ?? undefined}
            onRetry={() => void refreshProjects()}
            onLogin={() => navigate('/login', { state: { from: '/' } })}
          />
        )}
        {projectsStatus === 'listo' && projects.length === 0 && (
          <EmptyState
            title="Aún no tienes proyectos"
            message="Crea tu primer proyecto y empieza a diseñar tu espacio."
            actionLabel="Crear proyecto"
            onAction={() => navigate('/empezar')}
          />
        )}
        {projectsStatus === 'listo' && projects.length > 0 && (
          <div className="projects-section">
            <div className="section-heading">Mis proyectos</div>
            <div className="projects-grid">
              {projects.map((project) => {
                const cardBusy = busyAction?.endsWith(`:${project.id}`) ?? false
                const isRenaming = renamingId === project.id
                return (
                  <div key={project.id} className="project-card">
                    <div className="project-card-body">
                      {isRenaming ? (
                        <form className="project-rename-form" onSubmit={(event) => { event.preventDefault(); void handleRename(project.id) }}>
                          <label htmlFor={`project-name-${project.id}`}>Nombre del proyecto</label>
                          <input
                            id={`project-name-${project.id}`}
                            value={renamingValue}
                            maxLength={120}
                            onChange={(event) => setRenamingValue(event.target.value)}
                            aria-invalid={Boolean(nameError)}
                            aria-describedby={nameError ? `project-name-error-${project.id}` : undefined}
                            disabled={cardBusy}
                          />
                          {nameError && <span className="auth-field-error" id={`project-name-error-${project.id}`}>{nameError}</span>}
                          <div className="project-card-actions">
                            <button type="submit" className="button button-primary" disabled={cardBusy}>
                              {cardBusy ? 'Guardando…' : 'Guardar nombre'}
                            </button>
                            <button type="button" className="button button-secondary" disabled={cardBusy} onClick={() => setRenamingId(null)}>
                              Cancelar
                            </button>
                          </div>
                        </form>
                      ) : (
                        <>
                          <strong className="project-card-name">{project.name}</strong>
                          <small className="project-card-date">{new Date(project.savedAt).toLocaleString()}</small>
                          {openErrorId === project.id && (
                            <p className="project-operation-error" role="alert">
                              {operationError ?? 'Este proyecto ya no existe.'}
                              <button type="button" disabled={isBusy} onClick={() => void handleOpen(project.id)}>Reintentar</button>
                            </p>
                          )}
                        </>
                      )}
                    </div>
                    {!isRenaming && (
                      <div className="project-card-actions">
                        <button type="button" className="button button-primary" disabled={isBusy} onClick={() => void handleOpen(project.id)}>
                          {busyAction === `open:${project.id}` ? 'Abriendo…' : 'Abrir'}
                        </button>
                        <button type="button" className="button button-secondary" disabled={isBusy} onClick={() => beginRename(project.id, project.name)}>
                          Renombrar
                        </button>
                        <button type="button" className="button button-secondary" disabled={isBusy} onClick={() => void handleDuplicate(project.id)}>
                          {busyAction === `duplicate:${project.id}` ? 'Duplicando…' : 'Duplicar como Piso 2'}
                        </button>
                        <button
                          type="button"
                          className="button button-secondary"
                          disabled={isBusy || isLocalTestMode}
                          title={isLocalTestMode ? 'Disponible solo con proyectos guardados en tu cuenta' : undefined}
                          onClick={() => setSharingProject({ id: project.id, name: project.name })}
                        >
                          Compartir
                        </button>
                        <button type="button" className="button button-secondary" disabled={isBusy} onClick={() => void handleDelete(project.id, project.name)}>
                          {busyAction === `delete:${project.id}` ? 'Eliminando…' : 'Eliminar'}
                        </button>
                      </div>
                    )}
                  </div>
                )
              })}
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
      {sharingProject && (
        <ShareModal
          projectId={sharingProject.id}
          projectName={sharingProject.name}
          onClose={() => setSharingProject(null)}
        />
      )}
    </main>
  )
}
