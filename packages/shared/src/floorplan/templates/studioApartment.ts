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

export function createStudioApartment(): FloorPlan {
  const integratedRoomId = 'studio-integrated-room'
  const bathroomId = 'studio-bathroom'
  const rooms = [
    room(
      integratedRoomId,
      'Estar / dormitorio + cocina americana',
      [
        { x: 0, y: 0 },
        { x: 4, y: 0 },
        { x: 4, y: 2 },
        { x: 6, y: 2 },
        { x: 6, y: 5 },
        { x: 0, y: 5 },
      ],
      [
        furniture('studio-fridge', 'Refrigerador', 'refrigerador', [0.4, 1, 0.4], [0.65, 2, 0.7]),
        furniture('studio-stove', 'Estufa', 'estufa', [1.2, 0.45, 0.4], [0.6, 0.9, 0.6]),
        furniture('studio-sink', 'Lavaplatos', 'lavaplatos', [2, 0.45, 0.4], [0.65, 0.9, 0.6]),
        furniture('studio-bed', 'Cama doble', 'cama', [1.3, 0.24, 4], [1.35, 0.42, 1.9]),
        furniture('studio-sofa', 'Sofá', 'sofa', [3.15, 0.28, 3.8], [1.5, 0.56, 0.75]),
      ],
    ),
    room(
      bathroomId,
      'Baño',
      [
        { x: 4, y: 0 },
        { x: 6, y: 0 },
        { x: 6, y: 2 },
        { x: 4, y: 2 },
      ],
      [
        furniture('studio-shower', 'Ducha', 'ducha', [4.6, 0.05, 0.5], [0.8, 0.1, 0.8]),
        furniture('studio-toilet', 'Inodoro', 'inodoro', [5.55, 0.25, 0.5], [0.4, 0.5, 0.65]),
        furniture('studio-sink-bath', 'Lavamanos', 'lavamanos', [5.45, 0.45, 1.45], [0.55, 0.9, 0.45]),
      ],
    ),
  ]

  return {
    id: 'template-studio-apartment',
    name: 'Departamento Estudio',
    level: 1,
    wallHeightMeters: 2.3,
    rooms,
    walls: [
      wall('studio-north-integrated', { x: 0, y: 0 }, { x: 4, y: 0 }, [integratedRoomId]),
      wall('studio-north-bathroom', { x: 4, y: 0 }, { x: 6, y: 0 }, [bathroomId]),
      wall('studio-west', { x: 0, y: 0 }, { x: 0, y: 5 }, [integratedRoomId]),
      wall('studio-door-jamb-a', { x: 4, y: 0 }, { x: 4, y: 0.8 }, [integratedRoomId, bathroomId]),
      wall('studio-door-jamb-b', { x: 4, y: 1.6 }, { x: 4, y: 2 }, [integratedRoomId, bathroomId]),
      wall('studio-shared-south', { x: 4, y: 2 }, { x: 6, y: 2 }, [integratedRoomId, bathroomId]),
      wall('studio-east-bathroom', { x: 6, y: 0 }, { x: 6, y: 2 }, [bathroomId]),
      wall('studio-east-integrated', { x: 6, y: 2 }, { x: 6, y: 5 }, [integratedRoomId]),
      wall('studio-south', { x: 6, y: 5 }, { x: 0, y: 5 }, [integratedRoomId]),
    ],
  }
}
