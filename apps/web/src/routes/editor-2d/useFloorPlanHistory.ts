import { useCallback, useState, type Dispatch, type SetStateAction } from 'react'
import type { FloorPlan } from '@floorplan/shared'

interface UseFloorPlanHistoryOptions {
  floorPlan: FloorPlan
  setFloorPlan: Dispatch<SetStateAction<FloorPlan>>
  setSaved: Dispatch<SetStateAction<boolean>>
  clearSelection: () => void
}

export function useFloorPlanHistory({
  floorPlan,
  setFloorPlan,
  setSaved,
  clearSelection,
}: UseFloorPlanHistoryOptions) {
  const [past, setPast] = useState<FloorPlan[]>([])
  const [future, setFuture] = useState<FloorPlan[]>([])

  const updateFloorPlan = useCallback((next: FloorPlan) => {
    setPast((current) => [...current, floorPlan])
    setFuture([])
    setFloorPlan(next)
    setSaved(false)
  }, [floorPlan, setFloorPlan, setSaved])

  const undo = useCallback(() => {
    const previous = past[past.length - 1]
    if (!previous) return
    setPast((current) => current.slice(0, -1))
    setFuture((current) => [...current, floorPlan])
    setFloorPlan(previous)
    clearSelection()
    setSaved(false)
  }, [clearSelection, floorPlan, past, setFloorPlan, setSaved])

  const redo = useCallback(() => {
    const next = future[future.length - 1]
    if (!next) return
    setFuture((current) => current.slice(0, -1))
    setPast((current) => [...current, floorPlan])
    setFloorPlan(next)
    clearSelection()
    setSaved(false)
  }, [clearSelection, floorPlan, future, setFloorPlan, setSaved])

  const recordSnapshot = useCallback((snapshot: FloorPlan) => {
    setPast((current) => [...current, snapshot])
    setFuture([])
  }, [])

  return { past, future, updateFloorPlan, undo, redo, recordSnapshot }
}
