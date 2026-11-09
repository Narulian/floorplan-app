import { useCallback, type Dispatch, type SetStateAction } from 'react'
import type { FloorPlan } from '@floorplan/shared'
import { useProject } from '../../context/ProjectContext'

interface UseFloorPlanHistoryOptions {
  setSaved: Dispatch<SetStateAction<boolean>>
  clearSelection: () => void
}

export function useFloorPlanHistory({
  setSaved,
  clearSelection,
}: UseFloorPlanHistoryOptions) {
  const {
    canUndo,
    canRedo,
    commitFloorPlan,
    recordFloorPlanSnapshot,
    undoFloorPlan,
    redoFloorPlan,
  } = useProject()

  const updateFloorPlan = useCallback((next: SetStateAction<FloorPlan>) => {
    commitFloorPlan(next)
    setSaved(false)
  }, [commitFloorPlan, setSaved])

  const undo = useCallback(() => {
    if (!canUndo) return
    undoFloorPlan()
    clearSelection()
    setSaved(false)
  }, [canUndo, clearSelection, setSaved, undoFloorPlan])

  const redo = useCallback(() => {
    if (!canRedo) return
    redoFloorPlan()
    clearSelection()
    setSaved(false)
  }, [canRedo, clearSelection, redoFloorPlan, setSaved])

  const recordSnapshot = recordFloorPlanSnapshot

  return { canUndo, canRedo, updateFloorPlan, undo, redo, recordSnapshot }
}
