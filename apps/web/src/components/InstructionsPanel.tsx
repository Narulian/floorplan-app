import { useState } from 'react'

interface InstructionsPanelProps {
  editor: '2d' | '3d'
}

const contentByEditor = {
  '2d': {
    title: 'Editor 2D',
    body: 'Q: Seleccionar · W: Dibujar muro · E: Bloquear',
  },
  '3d': {
    title: 'Editor 3D',
    body: 'Clic: Seleccionar · Arrastra: Mover mueble · E: Bloquear · Rueda: Zoom',
  },
} as const

export default function InstructionsPanel({ editor }: InstructionsPanelProps) {
  const [isOpen, setIsOpen] = useState(false)
  const content = contentByEditor[editor]

  return (
    <div style={{ position: 'absolute', top: 16, right: 16, zIndex: 30, pointerEvents: 'none' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          background: 'rgba(255,255,255,0.9)',
          border: '1px solid rgba(18,59,74,0.12)',
          borderRadius: 12,
          boxShadow: '0 8px 20px rgba(0,0,0,0.08)',
          padding: isOpen ? '10px 12px' : '8px 10px',
          minWidth: isOpen ? 270 : 40,
          maxWidth: 320,
          transition: 'all 0.2s ease',
          pointerEvents: 'auto',
        }}
      >
        <button
          type="button"
          aria-label={isOpen ? 'Cerrar instrucciones' : 'Abrir instrucciones'}
          onClick={() => setIsOpen((current) => !current)}
          style={{
            width: 24,
            height: 24,
            borderRadius: '50%',
            border: '1px solid rgba(18,59,74,0.2)',
            background: '#f4f7f6',
            fontWeight: 700,
            cursor: 'pointer',
            pointerEvents: 'auto',
          }}
        >
          ?
        </button>
        {isOpen && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <strong style={{ fontSize: 12, color: '#123b4a', letterSpacing: 0.8, textTransform: 'uppercase' }}>
              {content.title}
            </strong>
            <span style={{ fontSize: 12, lineHeight: 1.4, color: '#365b62' }}>{content.body}</span>
          </div>
        )}
      </div>
    </div>
  )
}
