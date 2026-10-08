export interface Point2D {
  x: number
  y: number
}

export type RoomKind = 'living' | 'bedroom' | 'bathroom' | 'kitchen' | 'other'
export type FurnitureCategory =
  | 'cama'
  | 'cama_individual'
  | 'cama_matrimonio'
  | 'silla'
  | 'sofa'
  | 'mesa'
  | 'tv'
  | 'refrigerador'
  | 'estufa'
  | 'lavaplatos'
  | 'escritorio'
  | 'bañera'
  | 'inodoro'
  | 'ducha'
  | 'lavamanos'
  | 'otro'
  | string

export interface FurnitureItem {
  id: string
  name: string
  category: FurnitureCategory
  position: [number, number, number]
  size: [number, number, number]
  color: string
  note: string
  locked: boolean
  photo?: string
}

export interface Room {
  id: string
  name: string
  kind: RoomKind
  type?: string
  outline: Point2D[]
  furniture: FurnitureItem[]
  wallColor?: string
  floorColor?: string
}

export interface Wall {
  id: string
  start: Point2D
  end: Point2D
  thicknessMeters: number
  heightMeters: number
  roomIds: string[]
  locked: boolean
}

export interface FloorPlan {
  id: string
  name: string
  level: number
  rooms: Room[]
  walls: Wall[]
}

const wall = (
  id: string,
  start: Point2D,
  end: Point2D,
  roomIds: string[],
): Wall => ({
  id,
  start,
  end,
  thicknessMeters: 0.14,
  heightMeters: 2.3,
  roomIds,
  locked: false,
})

export const exampleFloorPlan: FloorPlan = {
  id: 'casa-valle-norte',
  name: 'Casa Valle Norte',
  level: 1,
  rooms: [
    {
      id: 'living',
      name: 'Living',
      kind: 'living',
      outline: [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 3 }, { x: 0, y: 3 }],
      furniture: [
        {
          id: 'sofa',
          name: 'Sofá modular',
          category: 'Living',
          position: [-2.1, 0.28, -1.55],
          size: [2.05, 0.56, 0.82],
          color: '#e17d52',
          note: 'Sofá de tres cuerpos junto a la ventana.',
          locked: false,
        },
        {
          id: 'coffee-table',
          name: 'Mesa de centro',
          category: 'Living',
          position: [-2.0, 0.12, -0.35],
          size: [1.05, 0.12, 0.62],
          color: '#d7b18a',
          note: 'Madera clara.',
          locked: false,
        },
      ],
    },
    {
      id: 'kitchen',
      name: 'Cocina',
      kind: 'kitchen',
      outline: [{ x: 4, y: 0 }, { x: 8, y: 0 }, { x: 8, y: 3 }, { x: 4, y: 3 }],
      furniture: [
        {
          id: 'kitchen-table',
          name: 'Mesa de cocina',
          category: 'Cocina',
          position: [2.0, 0.38, -1.5],
          size: [1.3, 0.76, 0.8],
          color: '#c49a6c',
          note: 'Mesa compacta para cuatro personas.',
          locked: false,
        },
      ],
    },
    {
      id: 'bedroom',
      name: 'Dormitorio',
      kind: 'bedroom',
      outline: [{ x: 0, y: 3 }, { x: 4, y: 3 }, { x: 4, y: 6 }, { x: 0, y: 6 }],
      furniture: [
        {
          id: 'bed',
          name: 'Cama doble',
          category: 'Dormitorio',
          position: [-2.0, 0.24, 1.5],
          size: [1.55, 0.42, 2.0],
          color: '#a4c7b5',
          note: 'Cama de dos plazas.',
          locked: false,
        },
      ],
    },
    {
      id: 'bathroom',
      name: 'Baño',
      kind: 'bathroom',
      outline: [{ x: 4, y: 3 }, { x: 8, y: 3 }, { x: 8, y: 6 }, { x: 4, y: 6 }],
      furniture: [
        {
          id: 'bath',
          name: 'Bañera',
          category: 'Baño',
          position: [2.2, 0.28, 1.55],
          size: [1.6, 0.56, 0.75],
          color: '#b9d8d8',
          note: 'Bañera junto al muro exterior.',
          locked: false,
        },
      ],
    },
  ],
  walls: [
    wall('north-living', { x: 0, y: 0 }, { x: 4, y: 0 }, ['living']),
    wall('west-living', { x: 0, y: 0 }, { x: 0, y: 3 }, ['living']),
    wall('living-kitchen', { x: 4, y: 0 }, { x: 4, y: 3 }, ['living', 'kitchen']),
    wall('north-kitchen', { x: 4, y: 0 }, { x: 8, y: 0 }, ['kitchen']),
    wall('east-kitchen', { x: 8, y: 0 }, { x: 8, y: 3 }, ['kitchen']),
    wall('living-bedroom', { x: 0, y: 3 }, { x: 4, y: 3 }, ['living', 'bedroom']),
    wall('kitchen-bathroom', { x: 4, y: 3 }, { x: 8, y: 3 }, ['kitchen', 'bathroom']),
    wall('west-bedroom', { x: 0, y: 3 }, { x: 0, y: 6 }, ['bedroom']),
    wall('bedroom-bathroom', { x: 4, y: 3 }, { x: 4, y: 6 }, ['bedroom', 'bathroom']),
    wall('east-bathroom', { x: 8, y: 3 }, { x: 8, y: 6 }, ['bathroom']),
    wall('south-bedroom', { x: 0, y: 6 }, { x: 4, y: 6 }, ['bedroom']),
    wall('south-bathroom', { x: 4, y: 6 }, { x: 8, y: 6 }, ['bathroom']),
  ],
}
