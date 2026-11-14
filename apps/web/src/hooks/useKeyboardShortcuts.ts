import { useEffect } from 'react'

export type EditorMode = 'draw-wall' | 'select'

export const EDITOR_MODE_SHORTCUTS = {
  select: 'q',
  drawWall: 'w',
  toggleLock: 'e',
} as const

interface ShortcutActions {
  enabled?: boolean
  mode?: EditorMode
  onCancel?: () => void
  onDelete?: () => void
  onEnter?: () => void
  onModeChange?: (mode: EditorMode) => void
  onRedo?: () => void
  onSave?: () => void
  onToggleLock?: () => void
  onUndo?: () => void
}

function isTextEditingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
    || target.isContentEditable
    || target.closest('[contenteditable="true"]') !== null
}

export function useKeyboardShortcuts(actions: ShortcutActions) {
  useEffect(() => {
    if (actions.enabled === false) return

    function handleKeyDown(event: KeyboardEvent) {
      if (isTextEditingTarget(event.target)) return

      const key = event.key.toLowerCase()
      if (event.key === 'Escape') {
        actions.onCancel?.()
        return
      }
      if (event.key === 'Enter') {
        if (event.target instanceof HTMLElement && ['BUTTON', 'A'].includes(event.target.tagName)) return
        if (actions.onEnter) {
          event.preventDefault()
          actions.onEnter()
        }
        return
      }
      if (key === EDITOR_MODE_SHORTCUTS.drawWall) {
        if (event.repeat) return
        actions.onModeChange?.('draw-wall')
        return
      }
      if (key === EDITOR_MODE_SHORTCUTS.select) {
        if (event.repeat) return
        actions.onModeChange?.('select')
        return
      }
      if (key === EDITOR_MODE_SHORTCUTS.toggleLock) {
        if (event.repeat) return
        if (actions.mode === 'select') actions.onToggleLock?.()
        return
      }
      if (event.key === 'Delete' || event.key === 'Backspace') {
        actions.onDelete?.()
        return
      }
      if ((event.ctrlKey || event.metaKey) && key === 's') {
        event.preventDefault()
        actions.onSave?.()
      }
      if ((event.ctrlKey || event.metaKey) && key === 'z') {
        event.preventDefault()
        if (event.shiftKey) actions.onRedo?.()
        else actions.onUndo?.()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [actions])
}
