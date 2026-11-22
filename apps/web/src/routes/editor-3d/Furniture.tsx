import { useEffect, useMemo, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import { Plane, Vector2, Vector3 } from 'three'
import type { FurnitureItem, Point2D, Room } from '@floorplan/shared'
import { getBounds } from '@floorplan/shared'
import LockMarker3D from './LockMarker3D'
import ProceduralFurniture from './ProceduralFurniture'

interface FurnitureProps {
  interactionEnabled: boolean
  rooms: Room[]
  onMove: (itemId: string, position: [number, number, number]) => void
  onMoveStart: () => void
  onDraggingChange: (dragging: boolean) => void
  onSelect: (item: FurnitureItem) => void
  selectedId: string | null
}

interface DragState {
  bounds: NonNullable<ReturnType<typeof getWorldBounds>>
  itemId: string
  itemSize: FurnitureItem['size']
  originalPosition: FurnitureItem['position']
  offsetX: number
  offsetZ: number
  pointerId: number
  roomId: string
  startX: number
  startZ: number
  historyRecorded: boolean
  y: number
}

function overlapsFurniture(item: FurnitureItem, others: FurnitureItem[]) {
  return others.some((other) => (
    Math.abs(item.position[0] - other.position[0]) < (item.size[0] + other.size[0]) / 2
    && Math.abs(item.position[2] - other.position[2]) < (item.size[2] + other.size[2]) / 2
  ))
}

function getWorldBounds(outline: Point2D[], centerX: number, centerY: number) {
  const bounds = getBounds(outline)
  if (!bounds) return null
  return {
    minX: bounds.minX - centerX,
    maxX: bounds.maxX - centerX,
    minZ: bounds.minY - centerY,
    maxZ: bounds.maxY - centerY,
  }
}

export default function Furniture({ interactionEnabled, rooms, onDraggingChange, onMove, onMoveStart, onSelect, selectedId }: FurnitureProps) {
  const dragState = useRef<DragState | null>(null)
  const suppressNextClick = useRef(false)
  const roomsRef = useRef(rooms)
  roomsRef.current = rooms
  const { camera, gl, raycaster } = useThree()
  const canvas = gl.domElement
  const floorPoints = rooms.flatMap((room) => room.outline)
  const floorBounds = getBounds(floorPoints)
  const centerX = floorBounds ? (floorBounds.minX + floorBounds.maxX) / 2 : 0
  const centerY = floorBounds ? (floorBounds.minY + floorBounds.maxY) / 2 : 0
  const floorPlane = useMemo(() => new Plane(new Vector3(0, 1, 0), 0), [])

  useEffect(() => {
    const dragging = dragState.current
    if (interactionEnabled || !dragging) return
    if (canvas.hasPointerCapture(dragging.pointerId)) canvas.releasePointerCapture(dragging.pointerId)
    dragState.current = null
    onDraggingChange(false)
  }, [canvas, interactionEnabled, onDraggingChange])

  useEffect(() => {
    const handlePointerMove = (event: PointerEvent) => {
      const dragging = dragState.current
      if (!interactionEnabled || !dragging || dragging.pointerId !== event.pointerId) return
      const rect = canvas.getBoundingClientRect()
      const pointer = new Vector2(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1,
      )
      raycaster.setFromCamera(pointer, camera)
      const floorPoint = raycaster.ray.intersectPlane(floorPlane, new Vector3())
      if (!floorPoint) return
      const x = floorPoint.x + dragging.offsetX
      const z = floorPoint.z + dragging.offsetZ
      if (Math.hypot(floorPoint.x - dragging.startX, floorPoint.z - dragging.startZ) > 0.04) {
        suppressNextClick.current = true
        if (!dragging.historyRecorded) {
          onMoveStart()
          dragging.historyRecorded = true
        }
      }
      const minX = dragging.bounds.minX + dragging.itemSize[0] / 2
      const maxX = dragging.bounds.maxX - dragging.itemSize[0] / 2
      const minZ = dragging.bounds.minZ + dragging.itemSize[2] / 2
      const maxZ = dragging.bounds.maxZ - dragging.itemSize[2] / 2
      const boundedX = minX > maxX ? (dragging.bounds.minX + dragging.bounds.maxX) / 2 : Math.max(minX, Math.min(maxX, x))
      const boundedZ = minZ > maxZ ? (dragging.bounds.minZ + dragging.bounds.maxZ) / 2 : Math.max(minZ, Math.min(maxZ, z))
      onMove(dragging.itemId, [boundedX + centerX, dragging.y, boundedZ + centerY])
    }
    const handlePointerEnd = (event: PointerEvent) => {
      const dragging = dragState.current
      if (dragging?.pointerId !== event.pointerId) return
      const room = roomsRef.current.find((candidate) => candidate.id === dragging.roomId)
      const item = room?.furniture.find((candidate) => candidate.id === dragging.itemId)
      if (item && room && overlapsFurniture(item, room.furniture.filter((candidate) => candidate.id !== item.id))) {
        onMove(dragging.itemId, dragging.originalPosition)
      }
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId)
      dragState.current = null
      onDraggingChange(false)
    }
    canvas.addEventListener('pointermove', handlePointerMove)
    canvas.addEventListener('pointerup', handlePointerEnd)
    canvas.addEventListener('pointercancel', handlePointerEnd)
    return () => {
      if (dragState.current) onDraggingChange(false)
      canvas.removeEventListener('pointermove', handlePointerMove)
      canvas.removeEventListener('pointerup', handlePointerEnd)
      canvas.removeEventListener('pointercancel', handlePointerEnd)
    }
  }, [camera, canvas, floorPlane, interactionEnabled, onDraggingChange, onMove, onMoveStart, raycaster])

  if (!floorBounds) return null

  return (
    <group>
      {rooms.flatMap((room) => room.furniture.map((item) => {
        const roomBounds = getWorldBounds(room.outline, centerX, centerY)
        return (
          <group
            key={item.id}
            position={[item.position[0] - centerX, item.position[1] - item.size[1] / 2, item.position[2] - centerY]}
            rotation-y={item.rotation ?? 0}
            onPointerDown={(event) => {
              if (!interactionEnabled) return
              event.stopPropagation()
              if (item.locked) return
              const floorPoint = event.ray.intersectPlane(floorPlane, new Vector3())
              if (!floorPoint || !roomBounds) return
              canvas.setPointerCapture(event.pointerId)
              onDraggingChange(true)
              dragState.current = {
                bounds: roomBounds,
                itemId: item.id,
                itemSize: item.size,
                originalPosition: item.position,
                offsetX: item.position[0] - centerX - floorPoint.x,
                offsetZ: item.position[2] - centerY - floorPoint.z,
                pointerId: event.pointerId,
                roomId: room.id,
                startX: floorPoint.x,
                startZ: floorPoint.z,
                historyRecorded: false,
                y: item.position[1],
              }
              suppressNextClick.current = false
            }}
            onClick={(event) => {
              if (!interactionEnabled) return
              event.stopPropagation()
              if (suppressNextClick.current) {
                suppressNextClick.current = false
                return
              }
              onSelect(item)
            }}
          >
            <ProceduralFurniture item={item} isSelected={selectedId === item.id} />
            {item.locked && <LockMarker3D />}
          </group>
        )
      }))}
    </group>
  )
}
