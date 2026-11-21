import type { FloorPlan, FurnitureItem } from '../exampleFloorPlan.js'
import type { FurniturePhotoUpdate } from '../photoFurniture.js'

export function addFurnitureToRoom(
  floorPlan: FloorPlan,
  roomId: string,
  furniture: FurnitureItem,
): FloorPlan {
  let roomFound = false
  const rooms = floorPlan.rooms.map((room) => {
    if (room.id !== roomId) return room
    roomFound = true
    return { ...room, furniture: [...room.furniture, furniture] }
  })
  return roomFound ? { ...floorPlan, rooms } : floorPlan
}

export function removeFurnitureFromPlan(
  floorPlan: FloorPlan,
  furnitureId: string,
): FloorPlan {
  let removed = false
  const rooms = floorPlan.rooms.map((room) => {
    const target = room.furniture.find((item) => item.id === furnitureId)
    if (!target || target.locked) return room
    removed = true
    return { ...room, furniture: room.furniture.filter((item) => item.id !== furnitureId) }
  })
  return removed ? { ...floorPlan, rooms } : floorPlan
}

export function applyFurnitureUpdatesInRoom(
  floorPlan: FloorPlan,
  roomId: string,
  updates: FurniturePhotoUpdate[],
): FloorPlan {
  let roomFound = false
  const rooms = floorPlan.rooms.map((room) => {
    if (room.id !== roomId) return room
    roomFound = true

    const replacements = new Map<string, FurnitureItem>()
    const additions: FurnitureItem[] = []
    for (const update of updates) {
      const target = update.replaceId
        ? room.furniture.find((item) => item.id === update.replaceId)
        : undefined
      if (target && !target.locked) {
        replacements.set(target.id, { ...update.furniture, id: target.id })
      } else {
        additions.push(update.furniture)
      }
    }

    return {
      ...room,
      furniture: [
        ...room.furniture.map((item) => replacements.get(item.id) ?? item),
        ...additions,
      ],
    }
  })
  return roomFound ? { ...floorPlan, rooms } : floorPlan
}

export function moveFurnitureInPlan(
  floorPlan: FloorPlan,
  furnitureId: string,
  position: FurnitureItem['position'],
): FloorPlan {
  let itemFound = false
  const rooms = floorPlan.rooms.map((room) => {
    let roomChanged = false
    const furniture = room.furniture.map((item) => {
      if (item.id !== furnitureId || item.locked) return item
      itemFound = true
      roomChanged = true
      return { ...item, position }
    })
    return roomChanged ? { ...room, furniture } : room
  })
  return itemFound ? { ...floorPlan, rooms } : floorPlan
}

export function updateFurnitureInPlan(
  floorPlan: FloorPlan,
  updatedFurniture: FurnitureItem,
): FloorPlan {
  let itemFound = false
  const rooms = floorPlan.rooms.map((room) => {
    let roomChanged = false
    const furniture = room.furniture.map((item) => {
      if (item.id !== updatedFurniture.id) return item
      itemFound = true
      roomChanged = true
      return updatedFurniture
    })
    return roomChanged ? { ...room, furniture } : room
  })
  return itemFound ? { ...floorPlan, rooms } : floorPlan
}
