export type LayerKind = 'walls' | 'furniture' | 'openings'

interface LayerIconProps {
  kind: LayerKind
}

export default function LayerIcon({ kind }: LayerIconProps) {
  if (kind === 'walls') {
    return (
      <svg className="layer-icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 6h18v12H3zM3 12h18M9 6v6m6 0v6" />
      </svg>
    )
  }
  if (kind === 'furniture') {
    return (
      <svg className="layer-icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 11V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3M4 12h16v6H4zM6 18v2m12-2v2M4 12V9m16 3V9" />
      </svg>
    )
  }
  return (
    <svg className="layer-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 20V4h16v16M4 12h9M13 4v16m0-8 7-7m-7 7 7 7" />
    </svg>
  )
}