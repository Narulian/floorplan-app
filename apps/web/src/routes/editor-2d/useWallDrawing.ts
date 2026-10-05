import { useCallback, useRef, useState } from 'react'
import type { Point2D } from '@floorplan/shared'

type SnapPoint = (point: Point2D) => Point2D | null
type ClosesRoom = (start: Point2D, end: Point2D) => boolean

function snapAngle(start: Point2D, end: Point2D): Point2D {
  const dx = end.x - start.x
  const dy = end.y - start.y
  const angle = Math.atan2(dy, dx)
  const snappedAngle = Math.round(angle / (Math.PI / 4)) * (Math.PI / 4)
  const length = Math.hypot(dx, dy)
  return {
    x: start.x + Math.cos(snappedAngle) * length,
    y: start.y + Math.sin(snappedAngle) * length,
  }
}

export function useWallDrawing() {
  const [draft, setDraft] = useState<Point2D[]>([])
  const [closed, setClosed] = useState<Point2D[] | null>(null)
  const draftRef = useRef<Point2D[]>([])

  const addPoint = useCallback((point: Point2D, findSnap: SnapPoint, closesRoom: ClosesRoom) => {
    const current = draftRef.current
    const snappedPoint = findSnap(point)
    if (current.length >= 3 && snappedPoint
      && Math.hypot(snappedPoint.x - current[0].x, snappedPoint.y - current[0].y) < 0.01) {
      setClosed([...current, current[0]])
      draftRef.current = []
      setDraft([])
      return
    }

    const previous = current[current.length - 1]
    const nextPoint = previous && !snappedPoint ? snapAngle(previous, point) : snappedPoint ?? point
    if (current.length > 0 && closesRoom(current[0], nextPoint)) {
      setClosed([...current, nextPoint])
      draftRef.current = []
      setDraft([])
      return
    }
    if (!previous) {
      draftRef.current = [nextPoint]
      setDraft([nextPoint])
      return
    }
    if (Math.hypot(nextPoint.x - previous.x, nextPoint.y - previous.y) < 0.01) return
    const next = [...current, nextPoint]
    draftRef.current = next
    setDraft(next)
  }, [])

  const reset = useCallback(() => {
    draftRef.current = []
    setDraft([])
    setClosed(null)
  }, [])

  const undo = useCallback(() => {
    const next = draftRef.current.slice(0, -1)
    draftRef.current = next
    setDraft(next)
  }, [])

  return { addPoint, closed, draft, reset, undo }
}
