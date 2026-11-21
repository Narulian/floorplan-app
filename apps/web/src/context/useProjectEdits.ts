import { useCallback } from 'react'
import {
  addFurnitureToRoom,
  applyFurnitureUpdatesInRoom,
  getWallColor,
  moveFurnitureInPlan,
  removeFurnitureFromPlan,
  updateFurnitureInPlan,
  type FloorPlan,
  type FurnitureItem,
  type FurniturePhotoUpdate,
  type Room,
  type Wall,
} from '@floorplan/shared'
import type { Dispatch, SetStateAction } from 'react'
import { classifyPlan } from './projectState'

interface ProjectEditOperations {
  updateFloorPlan: Dispatch<SetStateAction<FloorPlan>>
  commitFloorPlan: Dispatch<SetStateAction<FloorPlan>>
}

export function useProjectEdits({ updateFloorPlan, commitFloorPlan }: ProjectEditOperations) {
  const addFurniture = useCallback((roomId: string, furniture: FurnitureItem) => {
    commitFloorPlan((current) => {
      const next = addFurnitureToRoom(current, roomId, furniture)
      return next === current ? current : classifyPlan(next)
    })
  }, [commitFloorPlan])

  const applyFurnitureUpdates = useCallback((
    roomId: string,
    updates: FurniturePhotoUpdate[],
  ) => {
    commitFloorPlan((current) => {
      const next = applyFurnitureUpdatesInRoom(current, roomId, updates)
      return next === current ? current : classifyPlan(next)
    })
  }, [commitFloorPlan])

  const deleteFurniture = useCallback((furnitureId: string) => {
    commitFloorPlan((current) => {
      const next = removeFurnitureFromPlan(current, furnitureId)
      return next === current ? current : classifyPlan(next)
    })
  }, [commitFloorPlan])

  const updateFurniture = useCallback((furniture: FurnitureItem) => {
    commitFloorPlan((current) => classifyPlan(updateFurnitureInPlan(current, furniture)))
  }, [commitFloorPlan])

  const moveFurniture = useCallback((itemId: string, position: [number, number, number]) => {
    updateFloorPlan((current) => classifyPlan(moveFurnitureInPlan(current, itemId, position)))
  }, [updateFloorPlan])

  const updateWallHeight = useCallback((height: number) => {
    commitFloorPlan((current) =>
      current.wallHeightMeters === height ? current : { ...current, wallHeightMeters: height },
    )
  }, [commitFloorPlan])

  const updateRoomColors = useCallback((
    roomId: Room['id'],
    colors: Partial<Pick<Room, 'wallColor' | 'floorColor'>>,
  ) => {
    commitFloorPlan((current) => {
      const targetRoom = current.rooms.find((room) => room.id === roomId)
      if (!targetRoom) return current
      return {
        ...current,
        rooms: current.rooms.map((room) => room.id === roomId
          ? { ...room, ...colors, ...(room.floorLocked ? { floorColor: room.floorColor } : {}) }
          : room),
        walls: colors.wallColor === undefined
          ? current.walls
          : current.walls.map((wall) => {
              if (!wall.roomIds.includes(roomId)) return wall
              if (wall.locked) return { ...wall, color: wall.color ?? getWallColor(wall, current.rooms) }
              return { ...wall, color: colors.wallColor }
            }),
      }
    })
  }, [commitFloorPlan])

  const updateWallColor = useCallback((wallId: Wall['id'], color: string) => {
    commitFloorPlan((current) => {
      const wall = current.walls.find((item) => item.id === wallId)
      if (!wall || wall.locked) return current
      return {
        ...current,
        walls: current.walls.map((item) => item.id === wallId ? { ...item, color } : item),
      }
    })
  }, [commitFloorPlan])

  const updateFloorColor = useCallback((roomId: Room['id'], color: string) => {
    commitFloorPlan((current) => {
      const room = current.rooms.find((item) => item.id === roomId)
      if (!room || room.floorLocked) return current
      return {
        ...current,
        rooms: current.rooms.map((item) => item.id === roomId ? { ...item, floorColor: color } : item),
      }
    })
  }, [commitFloorPlan])

  const standardizeWallColors = useCallback((color: string) => {
    commitFloorPlan((current) => ({
      ...current,
      walls: current.walls.map((wall) => wall.locked ? wall : { ...wall, color }),
    }))
  }, [commitFloorPlan])

  const standardizeFloorColors = useCallback((color: string) => {
    commitFloorPlan((current) => ({
      ...current,
      rooms: current.rooms.map((room) => room.floorLocked ? room : { ...room, floorColor: color }),
    }))
  }, [commitFloorPlan])

  const toggleWallLock = useCallback((wallId: Wall['id']) => {
    commitFloorPlan((current) => ({
      ...current,
      walls: current.walls.map((wall) => wall.id === wallId
        ? { ...wall, locked: !wall.locked, color: wall.color ?? getWallColor(wall, current.rooms) }
        : wall),
    }))
  }, [commitFloorPlan])

  const toggleFloorLock = useCallback((roomId: Room['id']) => {
    commitFloorPlan((current) => ({
      ...current,
      rooms: current.rooms.map((room) => room.id === roomId
        ? { ...room, floorLocked: !room.floorLocked }
        : room),
    }))
  }, [commitFloorPlan])

  const toggleFurnitureLock = useCallback((furnitureId: FurnitureItem['id']) => {
    commitFloorPlan((current) => classifyPlan({
      ...current,
      rooms: current.rooms.map((room) => ({
        ...room,
        furniture: room.furniture.map((item) => item.id === furnitureId
          ? { ...item, locked: !item.locked }
          : item),
      })),
    }))
  }, [commitFloorPlan])

  return {
    addFurniture,
    applyFurnitureUpdates,
    deleteFurniture,
    updateFurniture,
    moveFurniture,
    updateWallHeight,
    updateRoomColors,
    updateWallColor,
    updateFloorColor,
    standardizeWallColors,
    standardizeFloorColors,
    toggleWallLock,
    toggleFloorLock,
    toggleFurnitureLock,
  }
}
