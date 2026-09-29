export interface FurnitureItem {
  id: string
  name: string
  category: string
  position: [number, number, number]
  size: [number, number, number]
  color: string
  note: string
  photo?: string
}

export const exampleFurniture: FurnitureItem[] = [
  {
    id: 'sofa',
    name: 'Sofá modular',
    category: 'Living',
    position: [-1.45, 0.28, 0.85],
    size: [2.05, 0.56, 0.82],
    color: '#e17d52',
    note: 'Sofá de tres cuerpos junto a la ventana.',
  },
  {
    id: 'table',
    name: 'Mesa de centro',
    category: 'Living',
    position: [0.15, 0.23, 0.15],
    size: [1.05, 0.12, 0.62],
    color: '#d7b18a',
    note: 'Madera clara.',
  },
  {
    id: 'bed',
    name: 'Cama doble',
    category: 'Dormitorio',
    position: [1.55, 0.24, -1.15],
    size: [1.55, 0.42, 2.0],
    color: '#a4c7b5',
    note: 'Cama de dos plazas.',
  },
]
