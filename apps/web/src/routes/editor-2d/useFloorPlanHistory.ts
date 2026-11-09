import { useCallback, type SetStateAction } from 'react'
import type { FloorPlan } from '@floorplan/shared'
import { useProject } from '../../context/ProjectContext'

interface UseFloorPlanHistoryOptions {
  clearSelection: () => void
}

export function useFloorPlanHistory({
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
  }, [commitFloorPlan])

  const undo = useCallback(() => {
    if (!canUndo) return
    undoFloorPlan()
    clearSelection()
  }, [canUndo, clearSelection, undoFloorPlan])

  const redo = useCallback(() => {
    if (!canRedo) return
    redoFloorPlan()
    clearSelection()
  }, [canRedo, clearSelection, redoFloorPlan])

  const recordSnapshot = recordFloorPlanSnapshot

  return { canUndo, canRedo, updateFloorPlan, undo, redo, recordSnapshot }
}
