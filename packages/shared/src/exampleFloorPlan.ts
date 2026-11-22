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
  | 'florero'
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
  /** Rotación en radianes alrededor del eje vertical; la usan los objetos de pared lateral. */
  rotation?: number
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
  floorLocked?: boolean
}

export interface Wall {
  id: string
  start: Point2D
  end: Point2D
  thicknessMeters: number
  heightMeters: number
  roomIds: string[]
  locked: boolean
  color?: string
}

export interface FloorPlan {
  id: string
  name: string
  level: number
  rooms: Room[]
  walls: Wall[]
  wallHeightMeters?: number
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
  name: 'Hogar genérico',
  level: 1,
  wallHeightMeters: 2.3,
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
          category: 'sofa',
          position: [1.9, 0.28, 1.45],
          size: [2.05, 0.56, 0.82],
          color: '#e17d52',
          note: 'Sofá de tres cuerpos junto a la ventana.',
          locked: false,
        },
        {
          id: 'living-tv',
          name: 'Televisor',
          category: 'tv',
          position: [2.0, 0.65, 2.75],
          size: [1.2, 0.72, 0.08],
          color: '#30383a',
          note: '',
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
          id: 'kitchen-fridge',
          name: 'Refrigerador',
          category: 'refrigerador',
          position: [7.25, 1.0, 1.5],
          size: [0.75, 2.0, 0.72],
          color: '#d8dedc',
          note: '',
          locked: false,
        },
        {
          id: 'kitchen-stove',
          name: 'Estufa',
          category: 'estufa',
          position: [5.0, 0.45, 0.45],
          size: [0.65, 0.9, 0.65],
          color: '#e5e3df',
          note: '',
          locked: false,
        },
      ],
    },
    {
      id: 'bedroom',
      name: 'Habitación',
      kind: 'bedroom',
      outline: [{ x: 0, y: 3 }, { x: 4, y: 3 }, { x: 4, y: 6 }, { x: 0, y: 6 }],
      furniture: [
        {
          id: 'bed',
          name: 'Cama doble',
          category: 'cama',
          position: [2.0, 0.24, 4.5],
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
          id: 'bath-shower',
          name: 'Ducha',
          category: 'ducha',
          position: [6.85, 0.05, 5.15],
          size: [1.05, 0.1, 1.05],
          color: '#b9d8d8',
          note: '',
          locked: false,
        },
        {
          id: 'bath-toilet',
          name: 'Inodoro',
          category: 'inodoro',
          position: [5.05, 0.25, 3.65],
          size: [0.45, 0.5, 0.7],
          color: '#f4f4f0',
          note: '',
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
