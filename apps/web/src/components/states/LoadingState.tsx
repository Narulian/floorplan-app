interface LoadingStateProps {
  message?: string
}

export default function LoadingState({ message = 'Cargando…' }: LoadingStateProps) {
  return (
    <div className="app-state" aria-busy="true" role="status" aria-live="polite">
      <span className="app-state-indicator" aria-hidden="true" />
      <p>{message}</p>
    </div>
  )
}
