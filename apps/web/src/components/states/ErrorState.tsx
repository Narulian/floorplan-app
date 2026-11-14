interface ErrorStateProps {
  message: string
  cause?: string
  status?: number
  onRetry: () => void
  onLogin: () => void
}

export default function ErrorState({ message, cause, status, onRetry, onLogin }: ErrorStateProps) {
  return (
    <section className="app-state app-state-card" role="alert">
      <h2>{message}</h2>
      {cause && <p>{cause}</p>}
      <div className="app-state-actions">
        <button className="button button-primary" type="button" onClick={onRetry}>
          Reintentar
        </button>
        {status === 401 && (
          <button className="button button-secondary" type="button" onClick={onLogin}>
            Iniciar sesión
          </button>
        )}
      </div>
    </section>
  )
}
