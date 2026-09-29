import { useEffect } from 'react'

interface ShortcutActions {
  onEscape?: () => void
  onRedo?: () => void
  onSave?: () => void
  onSelect?: () => void
  onUndo?: () => void
  onWall?: () => void
}

export function useKeyboardShortcuts(actions: ShortcutActions) {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const target = event.target
      if (target instanceof HTMLElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return

      if (event.key === 'Escape') actions.onEscape?.()
      if (event.key.toLowerCase() === 'v') actions.onSelect?.()
      if (event.key.toLowerCase() === 'w') actions.onWall?.()
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        event.preventDefault()
        actions.onSave?.()
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
        event.preventDefault()
        if (event.shiftKey) actions.onRedo?.()
        else actions.onUndo?.()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [actions])
}
