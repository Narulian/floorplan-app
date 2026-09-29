import { useCallback, useRef, useState } from 'react'
import type { Point2D } from '../../data/exampleRoom'

export function useWallDrawing() {
  const [draft, setDraft] = useState<Point2D[]>([])
  const [closed, setClosed] = useState<Point2D[] | null>(null)
  const draftRef = useRef<Point2D[]>([])

  const addPoint = useCallback((point: Point2D) => {
    const current = draftRef.current
    if (current.length >= 3 && Math.hypot(point.x - current[0].x, point.y - current[0].y) < 0.25) {
      setClosed(current)
      draftRef.current = []
      setDraft([])
      return
    }

    const previous = current[current.length - 1]
    if (!previous) {
      draftRef.current = [point]
      setDraft([point])
      return
    }
    const dx = point.x - previous.x
    const dy = point.y - previous.y
      const angle = Math.atan2(dy, dx)
      const snappedAngle = Math.round(angle / (Math.PI / 4)) * (Math.PI / 4)
      const length = Math.hypot(dx, dy)
    const next = [...current, {
      x: previous.x + Math.cos(snappedAngle) * length,
      y: previous.y + Math.sin(snappedAngle) * length,
    }]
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
