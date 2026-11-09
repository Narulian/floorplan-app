import type { FloorPlan, FurnitureItem } from '../exampleFloorPlan'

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
