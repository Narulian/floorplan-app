interface EmptyStateProps {
  title: string
  message: string
  actionLabel: string
  onAction: () => void
}

export default function EmptyState({ title, message, actionLabel, onAction }: EmptyStateProps) {
  return (
    <section className="app-state app-state-card">
      <h2>{title}</h2>
      <p>{message}</p>
      <button className="button button-primary" type="button" onClick={onAction}>
        {actionLabel}
      </button>
    </section>
  )
}
