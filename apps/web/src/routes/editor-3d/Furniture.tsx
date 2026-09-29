import type { FurnitureItem } from '../../data/exampleFurniture'

interface FurnitureProps {
  items: FurnitureItem[]
  onSelect: (item: FurnitureItem) => void
  selectedId: string | null
}

export default function Furniture({ items, onSelect, selectedId }: FurnitureProps) {
  return (
    <group>
      {items.map((item) => (
        <mesh
          key={item.id}
          position={item.position}
          onClick={(event) => {
            event.stopPropagation()
            onSelect(item)
          }}
          castShadow
          receiveShadow
        >
          <boxGeometry args={item.size} />
          <meshStandardMaterial color={item.color} emissive={selectedId === item.id ? '#273c38' : '#000000'} />
        </mesh>
      ))}
    </group>
  )
}
