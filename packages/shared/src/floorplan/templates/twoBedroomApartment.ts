import { detectRoomType, getRoomKindFromType } from '../../roomClassification.js'
import type { FloorPlan, FurnitureItem, Point2D, Room, Wall } from '../../exampleFloorPlan.js'

function furniture(
  id: string,
  name: string,
  category: FurnitureItem['category'],
  position: FurnitureItem['position'],
  size: FurnitureItem['size'],
): FurnitureItem {
  return { id, name, category, position, size, color: '#c9d2ce', note: '', locked: false }
}

function room(id: string, name: string, outline: Point2D[], items: FurnitureItem[]): Room {
  const type = detectRoomType(items)
  return { id, name, kind: getRoomKindFromType(type), type, outline, furniture: items }
}

function wall(id: string, start: Point2D, end: Point2D, roomIds: string[]): Wall {
  return { id, start, end, roomIds, thicknessMeters: 0.14, heightMeters: 2.3, locked: false }
}

export function createTwoBedroomApartment(): FloorPlan {
  const livingId = 'two-bedroom-living'
  const kitchenId = 'two-bedroom-kitchen'
  const bedroomOneId = 'two-bedroom-bedroom-one'
  const bedroomTwoId = 'two-bedroom-bedroom-two'
  const bathroomOneId = 'two-bedroom-bathroom-one'
  const bathroomTwoId = 'two-bedroom-bathroom-two'
  const rooms = [
    room(
      livingId,
      'Living-comedor',
      [{ x: 0, y: 0 }, { x: 5.8, y: 0 }, { x: 5.8, y: 3.5 }, { x: 0, y: 3.5 }],
      [
        furniture('apt2-sofa', 'Sofá', 'sofa', [2.5, 0.3, 0.8], [2, 0.6, 0.85]),
        furniture('apt2-tv', 'Televisor', 'tv', [2.5, 0.65, 0.1], [1.2, 0.72, 0.08]),
        furniture('apt2-dining-table', 'Mesa de comedor', 'mesa', [4.4, 0.75, 2.4], [1.2, 0.75, 0.9]),
        furniture('apt2-chair-left', 'Silla', 'silla', [3.5, 0.45, 2.4], [0.42, 0.9, 0.42]),
        furniture('apt2-chair-right', 'Silla', 'silla', [5.3, 0.45, 2.4], [0.42, 0.9, 0.42]),
        furniture('apt2-chair-top', 'Silla', 'silla', [4.4, 0.45, 1.65], [0.42, 0.9, 0.42]),
        furniture('apt2-chair-bottom', 'Silla', 'silla', [4.4, 0.45, 3.15], [0.42, 0.9, 0.42]),
      ],
    ),
    room(
      kitchenId,
      'Cocina',
      [{ x: 5.8, y: 0 }, { x: 9, y: 0 }, { x: 9, y: 3.5 }, { x: 5.8, y: 3.5 }],
      [
        furniture('apt2-fridge', 'Refrigerador', 'refrigerador', [8.55, 1, 0.65], [0.7, 2, 0.75]),
        furniture('apt2-stove', 'Estufa', 'estufa', [7.65, 0.45, 0.65], [0.6, 0.9, 0.65]),
        furniture('apt2-sink', 'Lavaplatos', 'lavaplatos', [6.75, 0.45, 0.65], [0.6, 0.9, 0.65]),
      ],
    ),
    room(
      bedroomOneId,
      'Dormitorio 1',
      [{ x: 0, y: 3.5 }, { x: 3.8, y: 3.5 }, { x: 3.8, y: 6.5 }, { x: 0, y: 6.5 }],
      [furniture('apt2-bed-one', 'Cama doble', 'cama', [1.7, 0.3, 5.2], [1.5, 0.42, 2])],
    ),
    room(
      bedroomTwoId,
      'Dormitorio 2',
      [{ x: 3.8, y: 3.5 }, { x: 6.8, y: 3.5 }, { x: 6.8, y: 6.5 }, { x: 3.8, y: 6.5 }],
      [
        furniture('apt2-bed-two', 'Cama doble', 'cama', [5.25, 0.3, 4.55], [1.4, 0.42, 1.9]),
        furniture('apt2-wardrobe', 'Armario', 'otro', [4.3, 1, 6.1], [0.8, 2, 0.45]),
      ],
    ),
    room(
      bathroomOneId,
      'Baño principal',
      [{ x: 6.8, y: 3.5 }, { x: 9, y: 3.5 }, { x: 9, y: 5 }, { x: 6.8, y: 5 }],
      [
        furniture('apt2-shower-one', 'Ducha', 'ducha', [8.45, 0.05, 4.05], [0.75, 0.1, 0.7]),
        furniture('apt2-toilet-one', 'Inodoro', 'inodoro', [7.15, 0.25, 4.55], [0.4, 0.5, 0.55]),
        furniture('apt2-sink-one', 'Lavamanos', 'lavamanos', [7.75, 0.45, 4.55], [0.4, 0.9, 0.35]),
      ],
    ),
    room(
      bathroomTwoId,
      'Baño en suite',
      [{ x: 6.8, y: 5 }, { x: 9, y: 5 }, { x: 9, y: 6.5 }, { x: 6.8, y: 6.5 }],
      [
        furniture('apt2-shower-two', 'Ducha', 'ducha', [8.4, 0.05, 5.55], [0.7, 0.1, 0.7]),
        furniture('apt2-toilet-two', 'Inodoro', 'inodoro', [7.15, 0.25, 6], [0.4, 0.5, 0.55]),
        furniture('apt2-sink-two', 'Lavamanos', 'lavamanos', [7.7, 0.45, 6], [0.4, 0.9, 0.35]),
      ],
    ),
  ]

  return {
    id: 'template-two-bedroom-apartment',
    name: 'Departamento 2D + 2B',
    level: 1,
    wallHeightMeters: 2.3,
    rooms,
    walls: [
      wall('two-bedroom-north-living', { x: 0, y: 0 }, { x: 5.8, y: 0 }, [livingId]),
      wall('two-bedroom-north-kitchen', { x: 5.8, y: 0 }, { x: 9, y: 0 }, [kitchenId]),
      wall('two-bedroom-west-living', { x: 0, y: 0 }, { x: 0, y: 3.5 }, [livingId]),
      wall('two-bedroom-west-bedroom-one', { x: 0, y: 3.5 }, { x: 0, y: 6.5 }, [bedroomOneId]),
      wall('two-bedroom-east-kitchen', { x: 9, y: 0 }, { x: 9, y: 3.5 }, [kitchenId]),
      wall('two-bedroom-east-bathroom-one', { x: 9, y: 3.5 }, { x: 9, y: 5 }, [bathroomOneId]),
      wall('two-bedroom-east-bathroom-two', { x: 9, y: 5 }, { x: 9, y: 6.5 }, [bathroomTwoId]),
      wall('two-bedroom-south-bedroom-one', { x: 0, y: 6.5 }, { x: 3.8, y: 6.5 }, [bedroomOneId]),
      wall('two-bedroom-south-bedroom-two', { x: 3.8, y: 6.5 }, { x: 6.8, y: 6.5 }, [bedroomTwoId]),
      wall('two-bedroom-south-bathroom-two', { x: 6.8, y: 6.5 }, { x: 9, y: 6.5 }, [bathroomTwoId]),
      wall('two-bedroom-kitchen-bedroom-one', { x: 5.8, y: 0 }, { x: 5.8, y: 1.4 }, [livingId, kitchenId]),
      wall('two-bedroom-kitchen-bedroom-two-a', { x: 5.8, y: 2.2 }, { x: 5.8, y: 3.5 }, [livingId, kitchenId]),
      wall('two-bedroom-living-bedroom-one-a', { x: 0, y: 3.5 }, { x: 1.2, y: 3.5 }, [livingId, bedroomOneId]),
      wall('two-bedroom-door-bedroom-one', { x: 2, y: 3.5 }, { x: 3.8, y: 3.5 }, [livingId, bedroomOneId]),
      wall('two-bedroom-living-bedroom-two', { x: 3.8, y: 3.5 }, { x: 5.8, y: 3.5 }, [livingId, bedroomTwoId]),
      wall('two-bedroom-kitchen-bedroom-two', { x: 5.8, y: 3.5 }, { x: 6.8, y: 3.5 }, [kitchenId, bedroomTwoId]),
      wall('two-bedroom-kitchen-bathroom-a', { x: 6.8, y: 3.5 }, { x: 7.7, y: 3.5 }, [kitchenId, bathroomOneId]),
      wall('two-bedroom-kitchen-bathroom-b', { x: 8.5, y: 3.5 }, { x: 9, y: 3.5 }, [kitchenId, bathroomOneId]),
      wall('two-bedroom-bedroom-one-door-a', { x: 3.8, y: 3.5 }, { x: 3.8, y: 4 }, [bedroomOneId, bedroomTwoId]),
      wall('two-bedroom-bedroom-one-door-b', { x: 3.8, y: 4.8 }, { x: 3.8, y: 6.5 }, [bedroomOneId, bedroomTwoId]),
      wall('two-bedroom-bedroom-two-bathroom-one', { x: 6.8, y: 3.5 }, { x: 6.8, y: 5 }, [bedroomTwoId, bathroomOneId]),
      wall('two-bedroom-bedroom-two-bathroom-two-a', { x: 6.8, y: 5 }, { x: 6.8, y: 5.4 }, [bedroomTwoId, bathroomTwoId]),
      wall('two-bedroom-bedroom-two-bathroom-two-b', { x: 6.8, y: 6.2 }, { x: 6.8, y: 6.5 }, [bedroomTwoId, bathroomTwoId]),
      wall('two-bedroom-bathrooms-shared', { x: 6.8, y: 5 }, { x: 9, y: 5 }, [bathroomOneId, bathroomTwoId]),
    ],
  }
}
