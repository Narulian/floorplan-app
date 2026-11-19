import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { ApiError } from '../lib/api/httpClient'
import {
  createShare,
  getShareStatus,
  revokeShare,
  type ShareStatus,
} from '../lib/shares/shareApi'

interface ShareModalProps {
  projectId: string
  projectName: string
  onClose: () => void
}

function toDateTimeLocalValue(date: Date): string {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return local.toISOString().slice(0, 16)
}

function formatDate(value: string | null): string {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString()
}

function describeError(error: unknown, fallback: string): string {
  if (error instanceof ApiError) return error.message
  return fallback
}

export default function ShareModal({ projectId, projectName, onClose }: ShareModalProps) {
  const [status, setStatus] = useState<ShareStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState<'crear' | 'revocar' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [expiresAtInput, setExpiresAtInput] = useState('')
  const [tokenUrl, setTokenUrl] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const minDateTime = useMemo(() => toDateTimeLocalValue(new Date()), [])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    void getShareStatus(projectId)
      .then((current) => { if (!cancelled) setStatus(current) })
      .catch((cause: unknown) => {
        if (!cancelled) setError(describeError(cause, 'No pudimos consultar el estado del enlace.'))
      })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [projectId])

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    let expiresAt: string | undefined
    if (expiresAtInput.trim()) {
      const parsed = new Date(expiresAtInput)
      if (Number.isNaN(parsed.getTime()) || parsed.getTime() <= Date.now()) {
        setError('La fecha de caducidad debe ser futura.')
        return
      }
      expiresAt = parsed.toISOString()
    }

    setBusy('crear')
    try {
      const created = await createShare(projectId, expiresAt)
      setTokenUrl(`${window.location.origin}/shared/${created.token}`)
      setCopied(false)
      setExpiresAtInput('')
      setStatus({ active: true, createdAt: created.createdAt, expiresAt: created.expiresAt })
    } catch (cause) {
      setError(describeError(cause, 'No pudimos crear el enlace. Inténtalo nuevamente.'))
    } finally {
      setBusy(null)
    }
  }

  async function handleRevoke() {
    if (!window.confirm('¿Revocar el enlace? Quien lo tenga dejará de poder abrir el proyecto.')) return
    setError(null)
    setBusy('revocar')
    try {
      await revokeShare(projectId)
      setStatus((current) => ({
        active: false,
        createdAt: current?.createdAt ?? null,
        expiresAt: current?.expiresAt ?? null,
      }))
      setTokenUrl(null)
    } catch (cause) {
      setError(describeError(cause, 'No pudimos revocar el enlace. Inténtalo nuevamente.'))
    } finally {
      setBusy(null)
    }
  }

  async function handleCopy() {
    if (!tokenUrl) return
    try {
      await navigator.clipboard.writeText(tokenUrl)
      setCopied(true)
    } catch {
      setError('No pudimos copiar el enlace. Selecciónalo y cópialo manualmente.')
    }
  }

  return (
    <div className="share-overlay" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <section
        aria-labelledby="share-dialog-title"
        aria-modal="true"
        className="share-modal"
        onKeyDownCapture={(event) => {
          event.stopPropagation()
          if (event.key === 'Escape') onClose()
        }}
        role="dialog"
      >
        <header className="share-modal-header">
          <div>
            <span className="eyebrow">COMPARTIR PROYECTO</span>
            <h2 id="share-dialog-title">{projectName}</h2>
          </div>
          <button type="button" className="close-button" aria-label="Cerrar compartir" onClick={onClose}>×</button>
        </header>
        <div className="share-modal-content">
          <p className="share-intro">Genera un enlace público de solo lectura para recorrer el plano en 3D. No necesita cuenta.</p>

          {loading && <p className="share-loading" role="status">Consultando el estado del enlace…</p>}
          {error && <p className="share-error" role="alert">{error}</p>}

          {!loading && status && (
            <div className={`share-status${status.active ? ' is-active' : ''}`}>
              <strong>{status.active ? 'Enlace activo' : 'Sin enlace activo'}</strong>
              <span>Creado: {formatDate(status.createdAt)}</span>
              <span>Caducidad: {formatDate(status.expiresAt)}</span>
            </div>
          )}

          {tokenUrl && (
            <div className="share-created">
              <label htmlFor="share-url">Enlace para compartir</label>
              <input
                id="share-url"
                readOnly
                value={tokenUrl}
                onFocus={(event) => event.currentTarget.select()}
              />
              <p>Guárdalo ahora: el token no se podrá volver a mostrar.</p>
              <button type="button" className="button button-primary" onClick={() => void handleCopy()}>
                {copied ? 'Copiado' : 'Copiar enlace'}
              </button>
            </div>
          )}

          <form className="share-form" onSubmit={(event) => void handleCreate(event)}>
            <label htmlFor="share-expires">Caducar automáticamente (opcional)</label>
            <input
              id="share-expires"
              type="datetime-local"
              min={minDateTime}
              value={expiresAtInput}
              onChange={(event) => setExpiresAtInput(event.currentTarget.value)}
              disabled={busy !== null}
            />
            <small>Si se deja vacío, el enlace no caduca.</small>
            <div className="share-modal-actions">
              <button type="submit" className="button button-primary" disabled={busy !== null}>
                {busy === 'crear' ? 'Generando…' : status?.active ? 'Regenerar enlace' : 'Crear enlace'}
              </button>
              {status?.active && (
                <button type="button" className="button button-secondary" disabled={busy !== null} onClick={() => void handleRevoke()}>
                  {busy === 'revocar' ? 'Revocando…' : 'Revocar enlace'}
                </button>
              )}
            </div>
          </form>

          {status?.active && <p className="share-warning">Regenerar el enlace revoca el anterior; solo el último token funciona.</p>}
        </div>
      </section>
    </div>
  )
}
