import { useEffect, useMemo, useRef, useState } from 'react'
import { Circle, Layer, Line, Stage } from 'react-konva'
import type { Point2D } from '../../data/exampleRoom'
import MeasurementsOverlay from './MeasurementsOverlay'

interface Canvas2DProps {
  drawing: boolean
  points: Point2D[]
  draft: Point2D[]
  onAddPoint: (point: Point2D) => void
}

export default function Canvas2D({ drawing, points, draft, onAddPoint }: Canvas2DProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const observer = new ResizeObserver(([entry]) => {
      setSize({ width: entry.contentRect.width, height: entry.contentRect.height })
    })
    observer.observe(container)
    return () => observer.disconnect()
  }, [])
  const { width, height } = size
  const scale = useMemo(() => Math.max(10, Math.min((width - 160) / 7.2, (height - 100) / 5.6, 110)), [width, height])
  const offsetX = Math.max(40, (width - 5.2 * scale) / 2)
  const offsetY = Math.max(40, (height - 3.8 * scale) / 2)
  const visiblePoints = draft.length > 0 ? draft : points
  const coordinates = visiblePoints.flatMap((point) => [point.x, point.y])

  return (
    <div className="konva-stage" ref={containerRef}>
      {width > 0 && height > 0 && <Stage
        width={width}
        height={height}
        onClick={(event) => {
          if (!drawing) return
          const position = event.target.getStage()?.getPointerPosition()
          if (position) onAddPoint({ x: (position.x - offsetX) / scale, y: (position.y - offsetY) / scale })
        }}
      >
        <Layer>
          <Line
            points={coordinates}
            closed={draft.length === 0 && points.length > 2}
            fill={draft.length === 0 ? '#e7f0eb' : undefined}
            stroke="#123b4a"
            strokeWidth={4 / scale}
            lineJoin="round"
            lineCap="round"
            dash={draft.length > 0 ? [10, 6] : undefined}
            x={offsetX}
            y={offsetY}
            scaleX={scale}
            scaleY={scale}
          />
          {points.length > 2 && draft.length === 0 && (
            <MeasurementsOverlay points={points.map((point) => ({ x: offsetX / scale + point.x, y: offsetY / scale + point.y }))} scale={scale} />
          )}
          {visiblePoints.map((point, index) => (
            <Circle key={index} x={offsetX + point.x * scale} y={offsetY + point.y * scale} radius={5} fill="#e17d52" stroke="#fff" strokeWidth={2} />
          ))}
        </Layer>
      </Stage>}
    </div>
  )
}
