import { useEffect, useMemo, useRef, useState } from 'react'
import { Circle, Group, Label, Layer, Line, Rect, Stage, Tag, Text } from 'react-konva'
import type { KonvaEventObject } from 'konva/lib/Node'
import { getBounds, getWallColor, type FloorPlan, type FurnitureItem, type Point2D } from '@floorplan/shared'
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
  onSelectFurniture?: (itemId: string) => void
  selectedFurnitureId: string | null
  onFurnitureDragStart?: () => void
  onFurnitureDragMove?: (itemId: string, position: [number, number, number]) => void
  onFurnitureDragEnd?: (itemId: string, position: [number, number, number]) => void
  onWallDragStart?: (wallId: string) => void
  onWallDragMove?: (wallId: string, point: Point2D) => void
  onWallDragEnd?: () => void
  snapPoint: (point: Point2D) => Point2D | null
  closesRoom: (start: Point2D, end: Point2D) => boolean
}

function isInsideOutline(point: Point2D, outline: Point2D[]) {
  let inside = false
  for (let index = 0, previous = outline.length - 1; index < outline.length; previous = index, index += 1) {
    const start = outline[previous]
    const end = outline[index]
    const cross = (point.x - start.x) * (end.y - start.y) - (point.y - start.y) * (end.x - start.x)
    const withinSegment = point.x >= Math.min(start.x, end.x) - 1e-8
      && point.x <= Math.max(start.x, end.x) + 1e-8
      && point.y >= Math.min(start.y, end.y) - 1e-8
      && point.y <= Math.max(start.y, end.y) + 1e-8
    if (Math.abs(cross) < 1e-8 && withinSegment) return true

    if ((start.y > point.y) !== (end.y > point.y)
      && point.x < ((end.x - start.x) * (point.y - start.y)) / (end.y - start.y) + start.x) {
      inside = !inside
    }
  }
  return inside
}

function closestPointOnOutline(point: Point2D, outline: Point2D[]): Point2D {
  let closest = outline[0] ?? point
  let closestDistance = Number.POSITIVE_INFINITY
  outline.forEach((start, index) => {
    const end = outline[(index + 1) % outline.length]
    const dx = end.x - start.x
    const dy = end.y - start.y
    const lengthSquared = dx * dx + dy * dy
    const projection = lengthSquared === 0
      ? 0
      : Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared))
    const candidate = { x: start.x + projection * dx, y: start.y + projection * dy }
    const distance = Math.hypot(candidate.x - point.x, candidate.y - point.y)
    if (distance < closestDistance) {
      closest = candidate
      closestDistance = distance
    }
  })
  return closest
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
  onSelectFurniture,
  selectedFurnitureId,
  onFurnitureDragStart,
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
  const [pointerWorld, setPointerWorld] = useState<Point2D | null>(null)
  const [floorPattern, setFloorPattern] = useState<HTMLImageElement | null>(null)
  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const observer = new ResizeObserver(([entry]) => {
      setSize({ width: entry.contentRect.width, height: entry.contentRect.height })
    })
    observer.observe(container)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    const image = new Image()
    image.onload = () => setFloorPattern(image)
    image.src = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16"><path d="M-4 4 4-4M0 16 16 0M12 20 20 12" stroke="#45685e" stroke-opacity=".36" stroke-width="1"/></svg>')}`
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
          dragDistance={5}
          onClick={(event) => {
            if (!drawing) return
            const position = event.target.getStage()?.getPointerPosition()
            if (position) {
              const point = { x: (position.x - offsetX) / scale, y: (position.y - offsetY) / scale }
              onAddPoint(point, snapPoint, closesRoom)
            }
          }}
          onMouseMove={(event) => {
            const position = event.target.getStage()?.getPointerPosition()
            if (drawing && position) setPointerWorld(toWorldPoint(position))
            const draggingWallId = draggingWallIdRef.current
            if (!draggingWallId || !onWallDragMove || !dragOriginRef.current) return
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
                      fill={room.floorColor ?? '#e7f0eb'}
                      stroke={room.id === selectedRoomId ? '#e17d52' : room.wallColor ?? '#c5d8d1'}
                      strokeWidth={room.id === selectedRoomId ? 3 / scale : 1.5 / scale}
                      onClick={(event) => {
                        if (drawing) return
                        event.cancelBubble = true
                        onSelectRoom(room.id)
                      }}
                    />
                    {floorPattern && <Line
                      points={room.outline.flatMap((point) => [point.x, point.y])}
                      closed
                      fillPatternImage={floorPattern}
                      fillPatternScaleX={1 / scale}
                      fillPatternScaleY={1 / scale}
                      listening={false}
                    />}
                    {room.floorLocked && <Line
                      points={room.outline.flatMap((point) => [point.x, point.y])}
                      closed
                      stroke="#315f5a"
                      strokeWidth={2 / scale}
                      dash={[5 / scale, 4 / scale]}
                      listening={false}
                    />}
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
            </Group>
          </Layer>
          <Layer>
            <Group x={offsetX} y={offsetY} scaleX={scale} scaleY={scale}>
              <Group>
                {floorPlan.rooms.flatMap((room) => room.furniture.map((item) => (
                  <Group
                    key={item.id}
                    x={item.position[0]}
                    y={item.position[2]}
                    draggable={!item.locked && !drawing}
                    dragBoundFunc={(position) => {
                      const roomBounds = getBounds(room.outline)
                      const worldPoint = {
                        x: (position.x - offsetX) / scale,
                        y: (position.y - offsetY) / scale,
                      }
                      const boundedByRoom = roomBounds ? {
                        x: Math.max(
                          roomBounds.minX + Math.min(item.size[0] / 2, (roomBounds.maxX - roomBounds.minX) / 2),
                          Math.min(roomBounds.maxX - Math.min(item.size[0] / 2, (roomBounds.maxX - roomBounds.minX) / 2), worldPoint.x),
                        ),
                        y: Math.max(
                          roomBounds.minY + Math.min(item.size[2] / 2, (roomBounds.maxY - roomBounds.minY) / 2),
                          Math.min(roomBounds.maxY - Math.min(item.size[2] / 2, (roomBounds.maxY - roomBounds.minY) / 2), worldPoint.y),
                        ),
                      } : worldPoint
                      const boundedPoint = isInsideOutline(boundedByRoom, room.outline)
                        ? boundedByRoom
                        : closestPointOnOutline(boundedByRoom, room.outline)
                      return {
                        x: boundedPoint.x * scale + offsetX,
                        y: boundedPoint.y * scale + offsetY,
                      }
                    }}
                    onMouseDown={(event) => {
                      if (drawing) return
                      event.cancelBubble = true
                      onSelectFurniture?.(item.id)
                    }}
                    onClick={(event) => {
                      if (drawing) return
                      event.cancelBubble = true
                      onSelectFurniture?.(item.id)
                    }}
                    onDragStart={() => onFurnitureDragStart?.()}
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
                    <Rect
                      x={-item.size[0] / 2}
                      y={-item.size[2] / 2}
                      width={item.size[0]}
                      height={item.size[2]}
                      stroke="#e17d52"
                      strokeWidth={0.06}
                      visible={item.id === selectedFurnitureId}
                      listening={false}
                    />
                    {item.locked && <Text
                      x={-5 / scale}
                      y={-item.size[2] / 2 - 15 / scale}
                      text="🔒"
                      fontSize={12 / scale}
                      listening={false}
                    />}
                  </Group>
                )))}
              </Group>
            </Group>
          </Layer>
          <Layer>
            <Group x={offsetX} y={offsetY} scaleX={scale} scaleY={scale}>
              {floorPlan.walls.map((wall) => (
                <Line
                  key={wall.id}
                  points={[wall.start.x, wall.start.y, wall.end.x, wall.end.y]}
                  stroke={wall.id === selectedWallId
                    ? '#e17d52'
                    : getWallColor(wall, floorPlan.rooms)}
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
              {floorPlan.walls.filter((wall) => wall.id === selectedWallId).map((wall) => (
                <WallDimension key={`dimension-${wall.id}`} start={wall.start} end={wall.end} scale={scale} />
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
              {drawing && pointerWorld && draft.length > 0 && (
                <WallDimension start={draft[draft.length - 1]} end={pointerWorld} scale={scale} />
              )}
              {drawing && draft.slice(1).map((point, index) => (
                <WallDimension key={`draft-dimension-${index}`} start={draft[index]} end={point} scale={scale} />
              ))}
            </Group>
          </Layer>
        </Stage>
      )}
    </div>
  )
}

function WallDimension({ start, end, scale }: { start: Point2D; end: Point2D; scale: number }) {
  const length = Math.hypot(end.x - start.x, end.y - start.y)
  if (length < 0.01) return null
  return (
    <Label x={(start.x + end.x) / 2} y={(start.y + end.y) / 2} offsetY={13 / scale} listening={false}>
      <Tag fill="#ffffff" stroke="#c9d9d5" strokeWidth={1 / scale} cornerRadius={3 / scale} />
      <Text text={`${length.toFixed(2)} m`} fontSize={11 / scale} padding={4 / scale} fill="#123b4a" />
    </Label>
  )
}
