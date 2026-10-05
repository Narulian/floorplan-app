import { useEffect, useMemo, useRef, useState } from 'react'
import { Circle, Group, Layer, Line, Stage, Text } from 'react-konva'
import { getBounds, type FloorPlan, type Point2D } from '@floorplan/shared'

interface Canvas2DProps {
  drawing: boolean
  floorPlan: FloorPlan
  draft: Point2D[]
  selectedWallId: string | null
  selectedRoomId: string | null
  onAddPoint: (
    point: Point2D,
    findSnap: (point: Point2D) => Point2D | null,
    closesRoom: (start: Point2D, end: Point2D) => boolean,
  ) => void
  onSelectWall: (wallId: string) => void
  onSelectRoom: (roomId: string) => void
  snapPoint: (point: Point2D) => Point2D | null
  closesRoom: (start: Point2D, end: Point2D) => boolean
}

export default function Canvas2D({ drawing, floorPlan, draft, selectedWallId, selectedRoomId, onAddPoint, onSelectRoom, onSelectWall, snapPoint, closesRoom }: Canvas2DProps) {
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

  const bounds = useMemo(
    () => getBounds([
      ...floorPlan.rooms.flatMap((room) => room.outline),
      ...floorPlan.walls.flatMap((wall) => [wall.start, wall.end]),
    ]),
    [floorPlan.rooms, floorPlan.walls],
  )
  const scale = useMemo(() => {
    if (!bounds) return 10
    const planWidth = Math.max(bounds.maxX - bounds.minX, 1)
    const planHeight = Math.max(bounds.maxY - bounds.minY, 1)
    return Math.max(10, Math.min((size.width - 160) / planWidth, (size.height - 100) / planHeight, 110))
  }, [bounds, size.height, size.width])
  const offsetX = bounds ? Math.max(40, (size.width - (bounds.maxX - bounds.minX) * scale) / 2 - bounds.minX * scale) : 40
  const offsetY = bounds ? Math.max(40, (size.height - (bounds.maxY - bounds.minY) * scale) / 2 - bounds.minY * scale) : 40

  return (
    <div className="konva-stage" ref={containerRef}>
      {size.width > 0 && size.height > 0 && (
        <Stage
          width={size.width}
          height={size.height}
          onClick={(event) => {
            if (!drawing || !bounds) return
            const position = event.target.getStage()?.getPointerPosition()
            if (position) {
              const point = { x: (position.x - offsetX) / scale, y: (position.y - offsetY) / scale }
              onAddPoint(point, snapPoint, closesRoom)
            }
          }}
        >
          <Layer>
            <Group x={offsetX} y={offsetY} scaleX={scale} scaleY={scale}>
              {floorPlan.rooms.map((room) => {
                const roomBounds = getBounds(room.outline)
                return (
                  <Group key={room.id}>
                    <Line
                      points={room.outline.flatMap((point) => [point.x, point.y])}
                      closed
                      fill={room.id === selectedRoomId ? '#f3e1d8' : '#e7f0eb'}
                      stroke={room.id === selectedRoomId ? '#e17d52' : '#c5d8d1'}
                      strokeWidth={1.5 / scale}
                      onClick={(event) => {
                        if (drawing) return
                        event.cancelBubble = true
                        onSelectRoom(room.id)
                      }}
                    />
                    {roomBounds && (
                      <Text
                        x={(roomBounds.minX + roomBounds.maxX) / 2}
                        y={(roomBounds.minY + roomBounds.maxY) / 2}
                        text={room.name}
                        fontSize={14 / scale}
                        fill="#718b85"
                        align="center"
                        offsetX={room.name.length * 3.5 / scale}
                        offsetY={7 / scale}
                        listening={false}
                      />
                    )}
                  </Group>
                )
              })}
              {floorPlan.walls.map((wall) => (
                <Line
                  key={wall.id}
                  points={[wall.start.x, wall.start.y, wall.end.x, wall.end.y]}
                  stroke={wall.id === selectedWallId ? '#e17d52' : '#123b4a'}
                  strokeWidth={wall.id === selectedWallId ? 7 / scale : 5 / scale}
                  hitStrokeWidth={18 / scale}
                  lineCap="round"
                  dash={wall.locked ? [8 / scale, 5 / scale] : undefined}
                  onClick={(event) => {
                    if (drawing) return
                    event.cancelBubble = true
                    onSelectWall(wall.id)
                  }}
                />
              ))}
              {floorPlan.walls.filter((wall) => wall.locked).map((wall) => (
                <Text
                  key={`lock-${wall.id}`}
                  x={(wall.start.x + wall.end.x) / 2}
                  y={(wall.start.y + wall.end.y) / 2}
                  text="🔒"
                  fontSize={12 / scale}
                  offsetX={6 / scale}
                  offsetY={6 / scale}
                  listening={false}
                />
              ))}
              {draft.length > 0 && (
                <>
                  <Line
                    points={draft.flatMap((point) => [point.x, point.y])}
                    stroke="#e17d52"
                    strokeWidth={4 / scale}
                    dash={[10 / scale, 6 / scale]}
                    lineCap="round"
                    listening={false}
                  />
                  {draft.length > 1 && (
                    <Line
                      points={[draft[draft.length - 1].x, draft[draft.length - 1].y, draft[0].x, draft[0].y]}
                      stroke="#e17d52"
                      strokeWidth={2 / scale}
                      dash={[8 / scale, 8 / scale]}
                      opacity={0.45}
                      listening={false}
                    />
                  )}
                  {draft.map((point, index) => (
                    <Circle key={index} x={point.x} y={point.y} radius={5 / scale} fill="#e17d52" stroke="#fff" strokeWidth={2 / scale} listening={false} />
                  ))}
                </>
              )}
            </Group>
          </Layer>
        </Stage>
      )}
    </div>
  )
}
