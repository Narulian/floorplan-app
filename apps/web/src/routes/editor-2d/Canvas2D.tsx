import { useEffect, useMemo, useRef, useState } from 'react'
import { Circle, Group, Layer, Line, Stage, Text } from 'react-konva'
import type { KonvaEventObject } from 'konva/lib/Node'
import { getBounds, type FloorPlan, type FurnitureItem, type Point2D } from '@floorplan/shared'
import FurnitureIcon from './FurnitureIcons'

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
  onFurnitureDragMove?: (itemId: string, position: [number, number, number]) => void
  onFurnitureDragEnd?: (itemId: string, position: [number, number, number]) => void
  onWallDragStart?: (wallId: string) => void
  onWallDragMove?: (wallId: string, point: Point2D) => void
  onWallDragEnd?: () => void
  snapPoint: (point: Point2D) => Point2D | null
  closesRoom: (start: Point2D, end: Point2D) => boolean
}

export default function Canvas2D({
  drawing,
  floorPlan,
  draft,
  selectedWallId,
  selectedRoomId,
  onAddPoint,
  onSelectRoom,
  onSelectWall,
  onFurnitureDragMove,
  onFurnitureDragEnd,
  onWallDragStart,
  onWallDragMove,
  onWallDragEnd,
  snapPoint,
  closesRoom,
}: Canvas2DProps) {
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
    if (!bounds) return Math.max(10, Math.min(80, (size.width - 100) / 5, (size.height - 100) / 5))
    const planWidth = Math.max(bounds.maxX - bounds.minX, 1)
    const planHeight = Math.max(bounds.maxY - bounds.minY, 1)
    return Math.max(10, Math.min((size.width - 160) / planWidth, (size.height - 100) / planHeight, 110))
  }, [bounds, size.height, size.width])
  const offsetX = bounds ? Math.max(40, (size.width - (bounds.maxX - bounds.minX) * scale) / 2 - bounds.minX * scale) : size.width / 2
  const offsetY = bounds ? Math.max(40, (size.height - (bounds.maxY - bounds.minY) * scale) / 2 - bounds.minY * scale) : size.height / 2
  const draggingWallIdRef = useRef<string | null>(null)
  const dragOriginRef = useRef<Point2D | null>(null)

  const toWorldPoint = (pointer: { x: number; y: number }) => ({
    x: (pointer.x - offsetX) / scale,
    y: (pointer.y - offsetY) / scale,
  })

  const handleWallPointerDown = (wallId: string, event: KonvaEventObject<MouseEvent>) => {
    if (drawing) return
    const stage = event.target.getStage()
    const pointer = stage?.getPointerPosition()
    if (!pointer) return
    dragOriginRef.current = toWorldPoint(pointer)
    draggingWallIdRef.current = wallId
    onSelectWall(wallId)
    onWallDragStart?.(wallId)
  }

  const finishWallDrag = () => {
    if (!draggingWallIdRef.current) return
    draggingWallIdRef.current = null
    dragOriginRef.current = null
    onWallDragEnd?.()
  }

  return (
    <div className="konva-stage" ref={containerRef}>
      {size.width > 0 && size.height > 0 && (
        <Stage
          width={size.width}
          height={size.height}
          onClick={(event) => {
            if (!drawing) return
            const position = event.target.getStage()?.getPointerPosition()
            if (position) {
              const point = { x: (position.x - offsetX) / scale, y: (position.y - offsetY) / scale }
              onAddPoint(point, snapPoint, closesRoom)
            }
          }}
          onMouseMove={(event) => {
            const draggingWallId = draggingWallIdRef.current
            if (!draggingWallId || !onWallDragMove || !dragOriginRef.current) return
            const position = event.target.getStage()?.getPointerPosition()
            if (!position) return
            const worldPoint = toWorldPoint(position)
            const distance = Math.hypot(worldPoint.x - dragOriginRef.current.x, worldPoint.y - dragOriginRef.current.y)
            if (distance < 0.08) return
            onWallDragMove(draggingWallId, worldPoint)
            dragOriginRef.current = worldPoint
          }}
          onMouseUp={finishWallDrag}
          onMouseLeave={finishWallDrag}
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
                    {room.furniture.map((item) => (
                      <Group
                        key={item.id}
                        x={item.position[0]}
                        y={item.position[2]}
                        scaleX={1}
                        scaleY={1}
                        draggable={!item.locked && !drawing}
                        dragBoundFunc={(pos) => {
                          const roomBounds = getBounds(room.outline)
                          if (!roomBounds) return pos
                          const halfWidth = item.size[0] / 2
                          const halfHeight = item.size[2] / 2
                          const worldX = (pos.x - offsetX) / scale
                          const worldY = (pos.y - offsetY) / scale
                          const clampedX = Math.min(Math.max(worldX, roomBounds.minX + halfWidth), roomBounds.maxX - halfWidth)
                          const clampedY = Math.min(Math.max(worldY, roomBounds.minY + halfHeight), roomBounds.maxY - halfHeight)
                          return {
                            x: clampedX * scale + offsetX,
                            y: clampedY * scale + offsetY,
                          }
                        }}
                        onClick={(event) => {
                          if (drawing) return
                          event.cancelBubble = true
                        }}
                        onDragStart={(event) => {
                          if (!drawing && !item.locked) event.cancelBubble = true
                        }}
                        onDragMove={(event) => {
                          if (drawing || item.locked || !onFurnitureDragMove) return
                          const nextPosition: [number, number, number] = [event.target.x(), item.position[1], event.target.y()]
                          onFurnitureDragMove(item.id, nextPosition)
                        }}
                        onDragEnd={(event) => {
                          if (drawing || item.locked || !onFurnitureDragEnd) return
                          const nextPosition: [number, number, number] = [event.target.x(), item.position[1], event.target.y()]
                          onFurnitureDragEnd(item.id, nextPosition)
                        }}
                      >
                        <FurnitureIcon item={item} />
                      </Group>
                    ))}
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
                  onMouseDown={(event) => {
                    if (drawing) return
                    handleWallPointerDown(wall.id, event)
                  }}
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
