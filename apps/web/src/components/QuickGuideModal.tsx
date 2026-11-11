interface QuickGuideModalProps {
  editor: '2d' | '3d'
  onClose: () => void
}

export default function QuickGuideModal({ editor, onClose }: QuickGuideModalProps) {
  return (
    <div className="quick-guide-overlay" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <section
        aria-labelledby="quick-guide-title"
        aria-modal="true"
        className="quick-guide-modal"
        onKeyDownCapture={(event) => {
          event.stopPropagation()
          if (event.key === 'Escape') onClose()
        }}
        role="dialog"
      >
        <header className="quick-guide-header">
          <div>
            <span className="eyebrow">GUÍA RÁPIDA · {editor.toUpperCase()}</span>
            <h2 id="quick-guide-title">Empieza a diseñar</h2>
          </div>
          <button type="button" className="close-button" aria-label="Cerrar guía rápida" onClick={onClose}>×</button>
        </header>
        <div className="quick-guide-content">
          {editor === '2d' ? (
            <>
              <p><kbd>W</kbd> activa Generar pared. Haz clic para trazar y pulsa <kbd>Enter</kbd> para confirmar.</p>
              <p><kbd>Q</kbd> vuelve a Seleccionar. Pulsa <kbd>Esc</kbd> para cancelar un trazo.</p>
              <p>Selecciona un muro, recinto o mueble para editarlo. <kbd>E</kbd> alterna su bloqueo.</p>
            </>
          ) : (
            <>
              <p>Arrastra para recorrer la escena y usa la rueda para acercar o alejar.</p>
              <p><kbd>Q</kbd> activa Seleccionar. Elige un mueble y arrástralo para cambiar su posición.</p>
              <p><kbd>E</kbd> alterna el bloqueo del elemento seleccionado. <kbd>Esc</kbd> limpia la selección.</p>
            </>
          )}
        </div>
      </section>
    </div>
  )
}