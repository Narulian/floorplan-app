import { useMemo } from 'react'
import type { FurnitureItem } from '@floorplan/shared'

interface ProceduralFurnitureProps {
  item: FurnitureItem
  isSelected: boolean
}

function normalizeCategoryName(category: string) {
  return category
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

export default function ProceduralFurniture({ item, isSelected }: ProceduralFurnitureProps) {
  const [width, height, depth] = item.size
  const emissive = isSelected ? '#273c38' : '#000000'
  const category = normalizeCategoryName(item.category)

  const geometry = useMemo(() => {
    switch (category) {
      case 'cama':
      case 'bed':
      case 'bedroom':
      case 'dormitorio':
      case 'cama individual':
      case 'single bed':
        return <SingleBedGeometry width={width} height={height} depth={depth} color={item.color} emissive={emissive} />
      case 'cama matrimonio':
      case 'cama matrimonial':
      case 'double bed':
        return <DoubleBedGeometry width={width} height={height} depth={depth} color={item.color} emissive={emissive} />
      case 'silla':
      case 'chair':
      case 'sillon':
        return <ChairGeometry width={width} height={height} depth={depth} color={item.color} emissive={emissive} />
      case 'sofa':
      case 'sofa modular':
      case 'sofá':
      case 'living':
        return <SofaGeometry width={width} height={height} depth={depth} color={item.color} emissive={emissive} />
      case 'mesa':
      case 'table':
      case 'mesa de centro':
      case 'cocina':
        return <TableGeometry width={width} height={height} depth={depth} color={item.color} emissive={emissive} />
      case 'tv':
      case 'television':
      case 'televisor':
        return <TVGeometry width={width} height={height} depth={depth} color={item.color} emissive={emissive} />
      case 'refrigerador':
      case 'refrigerator':
      case 'fridge':
      case 'nevera':
      case 'frigorifico':
        return <RefrigeratorGeometry width={width} height={height} depth={depth} color={item.color} emissive={emissive} />
      case 'microondas':
      case 'microwave':
        return <MicrowaveGeometry width={width} height={height} depth={depth} color={item.color} emissive={emissive} />
      case 'horno':
      case 'oven':
        return <OvenGeometry width={width} height={height} depth={depth} color={item.color} emissive={emissive} />
      case 'fregadero':
      case 'lavaplatos':
      case 'sink':
        return <SinkGeometry width={width} height={height} depth={depth} color={item.color} emissive={emissive} />
      case 'estufa':
      case 'stove':
      case 'cocina a gas':
        return <StoveGeometry width={width} height={height} depth={depth} color={item.color} emissive={emissive} />
      case 'ventana':
      case 'window':
        return <WindowGeometry width={width} height={height} depth={depth} color={item.color} emissive={emissive} />
      case 'puerta':
      case 'door':
        return <DoorGeometry width={width} height={height} depth={depth} color={item.color} emissive={emissive} />
      case 'campana':
      case 'campana extractora':
      case 'extractor':
      case 'hood':
        return <HoodGeometry width={width} height={height} depth={depth} color={item.color} emissive={emissive} />
      case 'modulo-cocina':
      case 'modulo de cocina':
      case 'cocina modular':
      case 'kitchen module':
        return <KitchenModuleGeometry width={width} height={height} depth={depth} color={item.color} emissive={emissive} />
      case 'alacena':
      case 'despensero':
      case 'pantry':
      case 'cabinet':
        return <CabinetGeometry width={width} height={height} depth={depth} color={item.color} emissive={emissive} />
      case 'encimera':
      case 'countertop':
      case 'counter':
      case 'isla':
      case 'isla de cocina':
        return <CountertopGeometry width={width} height={height} depth={depth} color={item.color} emissive={emissive} />
      case 'mueble':
      case 'mueble a medida':
      case 'armario':
      case 'gabinete':
      case 'cupboard':
        return <CustomFurnitureGeometry width={width} height={height} depth={depth} color={item.color} emissive={emissive} />
      case 'florero':
      case 'vase':
      case 'jarron':
      case 'potted plant':
        return <VaseGeometry width={width} height={height} depth={depth} color={item.color} emissive={emissive} />
      case 'bano':
      case 'baño':
      case 'banyera':
      case 'banera':
      case 'bañera':
      case 'ducha':
        return <BathTubGeometry width={width} height={height} depth={depth} color={item.color} emissive={emissive} />
      default:
        return <GenericGeometry width={width} height={height} depth={depth} color={item.color} emissive={emissive} />
    }
  }, [category, width, height, depth, item.color, emissive])

  return <>{geometry}</>
}

function BedGeometry({ width, height, depth, color, emissive }: { width: number; height: number; depth: number; color: string; emissive: string }) {
  const baseHeight = height * 0.24
  const mattressHeight = height * 0.25
  const headboardHeight = height * 0.22

  return (
    <group>
      <mesh position={[0, baseHeight / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, baseHeight, depth]} />
        <meshStandardMaterial color={color} emissive={emissive} />
      </mesh>
      <mesh position={[0, baseHeight + mattressHeight / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width * 0.96, mattressHeight, depth * 0.94]} />
        <meshStandardMaterial color={color} emissive={emissive} />
      </mesh>
      <mesh position={[0, baseHeight + mattressHeight + headboardHeight / 2, -depth / 2 + 0.05]} castShadow receiveShadow>
        <boxGeometry args={[width, headboardHeight, 0.12]} />
        <meshStandardMaterial color={color} emissive={emissive} />
      </mesh>
    </group>
  )
}

function SingleBedGeometry({ width, height, depth, color, emissive }: { width: number; height: number; depth: number; color: string; emissive: string }) {
  const bedWidth = Math.max(0.9, width)
  return (
    <group>
      <BedGeometry width={bedWidth} height={height} depth={depth} color={color} emissive={emissive} />
      <mesh position={[0, height * 0.53, -depth * 0.3]} castShadow receiveShadow>
        <boxGeometry args={[Math.min(0.55, bedWidth * 0.5), height * 0.08, depth * 0.22]} />
        <meshStandardMaterial color="#f5f5ef" emissive={emissive} />
      </mesh>
    </group>
  )
}

function DoubleBedGeometry({ width, height, depth, color, emissive }: { width: number; height: number; depth: number; color: string; emissive: string }) {
  const baseWidth = Math.max(1.5, width)
  const pillowWidth = baseWidth * 0.42
  const pillowDepth = depth * 0.26
  return (
    <group>
      <mesh position={[0, height * 0.13, 0]} castShadow receiveShadow>
        <boxGeometry args={[baseWidth, height * 0.24, depth]} />
        <meshStandardMaterial color={color} emissive={emissive} />
      </mesh>
      <mesh position={[0, height * 0.31, 0]} castShadow receiveShadow>
        <boxGeometry args={[baseWidth * 0.95, height * 0.22, depth * 0.92]} />
        <meshStandardMaterial color={color} emissive={emissive} />
      </mesh>
      <mesh position={[-baseWidth * 0.18, height * 0.42, -depth * 0.3]} castShadow receiveShadow>
        <boxGeometry args={[pillowWidth, height * 0.12, pillowDepth]} />
        <meshStandardMaterial color={color} emissive={emissive} />
      </mesh>
      <mesh position={[baseWidth * 0.18, height * 0.42, -depth * 0.3]} castShadow receiveShadow>
        <boxGeometry args={[pillowWidth, height * 0.12, pillowDepth]} />
        <meshStandardMaterial color={color} emissive={emissive} />
      </mesh>
      <mesh position={[0, height * 0.56, -depth / 2 + 0.06]} castShadow receiveShadow>
        <boxGeometry args={[baseWidth, height * 0.18, 0.12]} />
        <meshStandardMaterial color={color} emissive={emissive} />
      </mesh>
    </group>
  )
}

function ChairGeometry({ width, height, depth, color, emissive }: { width: number; height: number; depth: number; color: string; emissive: string }) {
  const seatHeight = height * 0.45
  const seatThickness = height * 0.08
  const backrestHeight = height * 0.5
  const legRadius = Math.min(width, depth) * 0.05

  return (
    <group>
      <mesh position={[0, seatHeight, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, seatThickness, depth]} />
        <meshStandardMaterial color={color} emissive={emissive} />
      </mesh>
      <mesh position={[0, seatHeight + backrestHeight / 2, -depth / 2 + 0.05]} castShadow receiveShadow>
        <boxGeometry args={[width, backrestHeight, 0.08]} />
        <meshStandardMaterial color={color} emissive={emissive} />
      </mesh>
      {[
        [-width / 2 + legRadius, seatHeight / 2, -depth / 2 + legRadius],
        [width / 2 - legRadius, seatHeight / 2, -depth / 2 + legRadius],
        [-width / 2 + legRadius, seatHeight / 2, depth / 2 - legRadius],
        [width / 2 - legRadius, seatHeight / 2, depth / 2 - legRadius],
      ].map((pos, i) => (
        <mesh key={i} position={pos as [number, number, number]} castShadow receiveShadow>
          <cylinderGeometry args={[legRadius, legRadius, seatHeight, 8]} />
          <meshStandardMaterial color={color} emissive={emissive} />
        </mesh>
      ))}
    </group>
  )
}

function SofaGeometry({ width, height, depth, color, emissive }: { width: number; height: number; depth: number; color: string; emissive: string }) {
  const baseHeight = height * 0.4
  const cushionHeight = height * 0.3
  const backrestHeight = height * 0.3
  const armWidth = width * 0.1

  return (
    <group>
      <mesh position={[0, baseHeight / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, baseHeight, depth]} />
        <meshStandardMaterial color={color} emissive={emissive} />
      </mesh>
      <mesh position={[0, baseHeight + cushionHeight / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width * 0.9, cushionHeight, depth * 0.8]} />
        <meshStandardMaterial color={color} emissive={emissive} />
      </mesh>
      <mesh position={[0, baseHeight + backrestHeight / 2, -depth / 2 + 0.1]} castShadow receiveShadow>
        <boxGeometry args={[width * 0.9, backrestHeight, 0.2]} />
        <meshStandardMaterial color={color} emissive={emissive} />
      </mesh>
      <mesh position={[-width / 2 + armWidth / 2, baseHeight + backrestHeight / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[armWidth, backrestHeight, depth * 0.9]} />
        <meshStandardMaterial color={color} emissive={emissive} />
      </mesh>
      <mesh position={[width / 2 - armWidth / 2, baseHeight + backrestHeight / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[armWidth, backrestHeight, depth * 0.9]} />
        <meshStandardMaterial color={color} emissive={emissive} />
      </mesh>
    </group>
  )
}

function TableGeometry({ width, height, depth, color, emissive }: { width: number; height: number; depth: number; color: string; emissive: string }) {
  const topThickness = height * 0.08
  const legRadius = Math.min(width, depth) * 0.06
  const legHeight = height - topThickness

  return (
    <group>
      <mesh position={[0, height - topThickness / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, topThickness, depth]} />
        <meshStandardMaterial color={color} emissive={emissive} />
      </mesh>
      {[
        [-width / 2 + legRadius, legHeight / 2, -depth / 2 + legRadius],
        [width / 2 - legRadius, legHeight / 2, -depth / 2 + legRadius],
        [-width / 2 + legRadius, legHeight / 2, depth / 2 - legRadius],
        [width / 2 - legRadius, legHeight / 2, depth / 2 - legRadius],
      ].map((pos, i) => (
        <mesh key={i} position={pos as [number, number, number]} castShadow receiveShadow>
          <cylinderGeometry args={[legRadius, legRadius, legHeight, 8]} />
          <meshStandardMaterial color={color} emissive={emissive} />
        </mesh>
      ))}
    </group>
  )
}

function TVGeometry({ width, height, depth, color, emissive }: { width: number; height: number; depth: number; color: string; emissive: string }) {
  const screenThickness = depth * 0.12
  const standWidth = width * 0.28
  const standHeight = height * 0.15

  return (
    <group>
      <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, height * 0.85, screenThickness]} />
        <meshStandardMaterial color={color} emissive={emissive} />
      </mesh>
      <mesh position={[0, standHeight / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[standWidth, standHeight, depth * 0.5]} />
        <meshStandardMaterial color={color} emissive={emissive} />
      </mesh>
    </group>
  )
}

function RefrigeratorGeometry({ width, height, depth, color, emissive }: { width: number; height: number; depth: number; color: string; emissive: string }) {
  const doorDepth = Math.max(0.06, depth * 0.12)
  const handleX = width * 0.32
  const handleZ = depth / 2 + doorDepth + 0.02
  const doorColor = '#f4f7f6'

  return (
    <group>
      <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, height, depth]} />
        <meshStandardMaterial color={color} emissive={emissive} />
      </mesh>
      <mesh position={[0, height * 0.66, depth / 2 + doorDepth / 2]} castShadow receiveShadow>
        <boxGeometry args={[width * 0.92, height * 0.56, doorDepth]} />
        <meshStandardMaterial color={doorColor} emissive={emissive} />
      </mesh>
      <mesh position={[0, height * 0.23, depth / 2 + doorDepth / 2]} castShadow receiveShadow>
        <boxGeometry args={[width * 0.92, height * 0.34, doorDepth]} />
        <meshStandardMaterial color={doorColor} emissive={emissive} />
      </mesh>
      <mesh position={[handleX, height * 0.66, handleZ]} castShadow receiveShadow>
        <boxGeometry args={[0.035, height * 0.18, 0.035]} />
        <meshStandardMaterial color="#74837f" emissive={emissive} />
      </mesh>
      <mesh position={[handleX, height * 0.23, handleZ]} castShadow receiveShadow>
        <boxGeometry args={[0.035, height * 0.12, 0.035]} />
        <meshStandardMaterial color="#74837f" emissive={emissive} />
      </mesh>
    </group>
  )
}

function VaseGeometry({ width, height, color, emissive }: { width: number; height: number; depth: number; color: string; emissive: string }) {
  const bodyRadius = Math.max(0.08, width * 0.32)
  const neckRadius = Math.max(0.04, width * 0.14)

  return (
    <group>
      <mesh position={[0, height * 0.26, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[bodyRadius * 0.8, bodyRadius, height * 0.52, 16]} />
        <meshStandardMaterial color={color} emissive={emissive} />
      </mesh>
      <mesh position={[0, height * 0.65, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[neckRadius, bodyRadius * 0.8, height * 0.26, 16]} />
        <meshStandardMaterial color={color} emissive={emissive} />
      </mesh>
      <mesh position={[0, height * 0.86, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[neckRadius * 1.3, neckRadius * 1.3, height * 0.06, 16]} />
        <meshStandardMaterial color="#f3eee6" emissive={emissive} />
      </mesh>
      <mesh position={[-bodyRadius * 0.55, height * 0.78, 0]} rotation={[0, 0, -0.6]} castShadow>
        <sphereGeometry args={[bodyRadius * 0.4, 8, 8]} />
        <meshStandardMaterial color="#6f9b76" emissive={emissive} />
      </mesh>
      <mesh position={[bodyRadius * 0.55, height * 0.76, 0]} rotation={[0, 0, 0.6]} castShadow>
        <sphereGeometry args={[bodyRadius * 0.36, 8, 8]} />
        <meshStandardMaterial color="#6f9b76" emissive={emissive} />
      </mesh>
    </group>
  )
}

function MicrowaveGeometry({ width, height, depth, color, emissive }: { width: number; height: number; depth: number; color: string; emissive: string }) {
  const doorDepth = Math.max(0.03, depth * 0.06)
  return (
    <group>
      <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, height, depth]} />
        <meshStandardMaterial color={color} emissive={emissive} />
      </mesh>
      <mesh position={[-width * 0.06, height * 0.55, depth / 2 + doorDepth / 2]} castShadow receiveShadow>
        <boxGeometry args={[width * 0.62, height * 0.52, doorDepth]} />
        <meshStandardMaterial color="#26383a" emissive={emissive} />
      </mesh>
      <mesh position={[width * 0.34, height * 0.55, depth / 2 + doorDepth]} castShadow receiveShadow>
        <boxGeometry args={[0.025, height * 0.16, 0.025]} />
        <meshStandardMaterial color="#74837f" emissive={emissive} />
      </mesh>
    </group>
  )
}

function OvenGeometry({ width, height, depth, color, emissive }: { width: number; height: number; depth: number; color: string; emissive: string }) {
  const doorDepth = Math.max(0.03, depth * 0.06)
  return (
    <group>
      <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, height, depth]} />
        <meshStandardMaterial color={color} emissive={emissive} />
      </mesh>
      <mesh position={[0, height * 0.48, depth / 2 + doorDepth / 2]} castShadow receiveShadow>
        <boxGeometry args={[width * 0.84, height * 0.6, doorDepth]} />
        <meshStandardMaterial color="#273638" emissive={emissive} />
      </mesh>
      <mesh position={[0, height * 0.72, depth / 2 + doorDepth]} castShadow receiveShadow>
        <boxGeometry args={[width * 0.66, 0.025, 0.035]} />
        <meshStandardMaterial color="#9aa7a4" emissive={emissive} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[side * width * 0.34, height * 0.9, depth / 2 + doorDepth]}
          rotation={[Math.PI / 2, 0, 0]}
          castShadow
        >
          <cylinderGeometry args={[0.025, 0.025, 0.03, 12]} />
          <meshStandardMaterial color="#74837f" emissive={emissive} />
        </mesh>
      ))}
    </group>
  )
}

function SinkGeometry({ width, height, depth, color, emissive }: { width: number; height: number; depth: number; color: string; emissive: string }) {
  return (
    <group>
      <mesh position={[0, height * 0.35, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, height * 0.7, depth]} />
        <meshStandardMaterial color={color} emissive={emissive} />
      </mesh>
      <mesh position={[0, height * 0.76, 0]} castShadow receiveShadow>
        <boxGeometry args={[width * 0.72, height * 0.12, depth * 0.62]} />
        <meshStandardMaterial color="#9aa7a4" emissive={emissive} />
      </mesh>
      <mesh position={[0, height * 1.05, -depth * 0.34]} castShadow>
        <cylinderGeometry args={[0.018, 0.018, height * 0.9, 10]} />
        <meshStandardMaterial color="#b7c1be" emissive={emissive} />
      </mesh>
      <mesh position={[0, height * 1.45, -depth * 0.2]} castShadow>
        <boxGeometry args={[0.025, 0.025, depth * 0.3]} />
        <meshStandardMaterial color="#b7c1be" emissive={emissive} />
      </mesh>
    </group>
  )
}

function StoveGeometry({ width, height, depth, color, emissive }: { width: number; height: number; depth: number; color: string; emissive: string }) {
  const burnerRadius = Math.min(width, depth) * 0.13
  return (
    <group>
      <mesh position={[0, height * 0.38, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, height * 0.76, depth]} />
        <meshStandardMaterial color={color} emissive={emissive} />
      </mesh>
      <mesh position={[0, height * 0.79, 0]} castShadow receiveShadow>
        <boxGeometry args={[width * 0.96, height * 0.06, depth * 0.96]} />
        <meshStandardMaterial color="#c9d1cf" emissive={emissive} />
      </mesh>
      {[-1, 1].flatMap((x) => [-1, 1].map((z) => (
        <mesh
          key={`${x}-${z}`}
          position={[x * width * 0.23, height * 0.84, z * depth * 0.23]}
          castShadow
        >
          <cylinderGeometry args={[burnerRadius, burnerRadius, 0.02, 16]} />
          <meshStandardMaterial color="#394442" emissive={emissive} />
        </mesh>
      )))}
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[side * width * 0.22, height * 0.38, depth / 2 + 0.02]}
          rotation={[Math.PI / 2, 0, 0]}
          castShadow
        >
          <cylinderGeometry args={[0.025, 0.025, 0.03, 12]} />
          <meshStandardMaterial color="#74837f" emissive={emissive} />
        </mesh>
      ))}
    </group>
  )
}

function HoodGeometry({ width, height, depth, color, emissive }: { width: number; height: number; depth: number; color: string; emissive: string }) {
  return (
    <group>
      <mesh position={[0, height * 0.55, 0]} castShadow receiveShadow>
        <boxGeometry args={[width * 0.92, height * 0.5, depth * 0.82]} />
        <meshStandardMaterial color={color} emissive={emissive} />
      </mesh>
      <mesh position={[0, height * 0.86, -depth * 0.12]} castShadow receiveShadow>
        <boxGeometry args={[width * 0.34, height * 0.24, depth * 0.34]} />
        <meshStandardMaterial color={color} emissive={emissive} />
      </mesh>
      <mesh position={[0, height * 0.31, depth * 0.42]} castShadow receiveShadow>
        <boxGeometry args={[width * 0.76, height * 0.08, depth * 0.04]} />
        <meshStandardMaterial color="#5f6d6a" emissive={emissive} />
      </mesh>
    </group>
  )
}

function WindowGeometry({ width, height, depth, color, emissive }: { width: number; height: number; depth: number; color: string; emissive: string }) {
  const frame = Math.max(0.05, Math.min(width, height) * 0.09)
  const frameDepth = Math.max(depth * 0.8, 0.04)
  const openingWidth = Math.max(0.05, width - frame * 2)
  const openingHeight = Math.max(0.05, height - frame * 2)
  return (
    <group position={[0, height / 2, 0]}>
      <mesh position={[0, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[openingWidth, openingHeight, Math.max(0.02, depth * 0.35)]} />
        <meshStandardMaterial color="#a9c9d1" emissive="#1d3038" transparent opacity={0.65} roughness={0.2} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh
          key={`stile-${side}`}
          position={[side * (width - frame) / 2, 0, 0]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[frame, height, frameDepth]} />
          <meshStandardMaterial color={color} emissive={emissive} />
        </mesh>
      ))}
      {[-1, 1].map((side) => (
        <mesh
          key={`rail-${side}`}
          position={[0, side * (height - frame) / 2, 0]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[width, frame, frameDepth]} />
          <meshStandardMaterial color={color} emissive={emissive} />
        </mesh>
      ))}
      <mesh position={[0, 0, frameDepth / 2]} castShadow>
        <boxGeometry args={[Math.max(0.03, frame * 0.45), openingHeight, Math.max(0.02, frameDepth * 0.35)]} />
        <meshStandardMaterial color={color} emissive={emissive} />
      </mesh>
      <mesh position={[0, 0, frameDepth / 2]} castShadow>
        <boxGeometry args={[openingWidth, Math.max(0.03, frame * 0.35), Math.max(0.02, frameDepth * 0.35)]} />
        <meshStandardMaterial color={color} emissive={emissive} />
      </mesh>
    </group>
  )
}

function DoorGeometry({ width, height, depth, color, emissive }: { width: number; height: number; depth: number; color: string; emissive: string }) {
  const frame = Math.max(0.05, width * 0.08)
  const panelDepth = Math.max(0.04, depth * 0.7)
  return (
    <group position={[0, height / 2, 0]}>
      <mesh position={[0, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, height, panelDepth]} />
        <meshStandardMaterial color={color} emissive={emissive} />
      </mesh>
      <mesh position={[0, height * 0.28, panelDepth / 2 + 0.015]} castShadow receiveShadow>
        <boxGeometry args={[width - frame * 2, height * 0.46, 0.03]} />
        <meshStandardMaterial color="#c3b39c" emissive={emissive} />
      </mesh>
      <mesh position={[0, -height * 0.24, panelDepth / 2 + 0.015]} castShadow receiveShadow>
        <boxGeometry args={[width - frame * 2, height * 0.38, 0.03]} />
        <meshStandardMaterial color="#c3b39c" emissive={emissive} />
      </mesh>
      <mesh
        position={[width * 0.32, 0, panelDepth / 2 + 0.06]}
        rotation={[Math.PI / 2, 0, 0]}
        castShadow
      >
        <cylinderGeometry args={[0.025, 0.025, 0.09, 12]} />
        <meshStandardMaterial color="#8f9a97" emissive={emissive} />
      </mesh>
    </group>
  )
}

function KitchenModuleGeometry({ width, height, depth, color, emissive }: { width: number; height: number; depth: number; color: string; emissive: string }) {
  const doorDepth = Math.max(0.03, depth * 0.05)
  const slabHeight = Math.max(0.04, Math.min(0.06, height * 0.03))
  const counterHeight = Math.min(0.92, height * 0.45)
  const baseHeight = Math.max(0.1, counterHeight - slabHeight)
  const nicheBottom = counterHeight + 0.01
  const nicheTop = Math.min(height - 0.08, nicheBottom + 0.42)
  const upperBottom = nicheTop + 0.02
  const upperHeight = Math.max(0.1, height - upperBottom)
  const frame = Math.max(0.04, width * 0.03)
  const nicheHeight = nicheTop - nicheBottom
  const handleColor = '#74837f'

  return (
    <group>
      <mesh position={[0, baseHeight / 2, -depth * 0.03]} castShadow receiveShadow>
        <boxGeometry args={[width, baseHeight, depth * 0.9]} />
        <meshStandardMaterial color={color} emissive={emissive} />
      </mesh>
      <mesh position={[0, baseHeight + slabHeight / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, slabHeight, depth]} />
        <meshStandardMaterial color="#d7dbd8" emissive={emissive} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={`base-${side}`}>
          <mesh
            position={[side * width * 0.24, baseHeight * 0.52, depth * 0.45 + doorDepth / 2]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[width * 0.46, baseHeight * 0.82, doorDepth]} />
            <meshStandardMaterial color={color} emissive={emissive} />
          </mesh>
          <mesh
            position={[side * width * 0.04, baseHeight * 0.52, depth * 0.45 + doorDepth]}
            castShadow
          >
            <boxGeometry args={[0.02, baseHeight * 0.14, 0.02]} />
            <meshStandardMaterial color={handleColor} emissive={emissive} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, (nicheBottom + nicheTop) / 2, -depth * 0.42]} castShadow receiveShadow>
        <boxGeometry args={[width * 0.94, nicheHeight, 0.02]} />
        <meshStandardMaterial color="#e6e5e1" emissive={emissive} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh
          key={`niche-${side}`}
          position={[side * (width / 2 - frame / 2), (nicheBottom + nicheTop) / 2, 0]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[frame, nicheHeight, depth * 0.9]} />
          <meshStandardMaterial color={color} emissive={emissive} />
        </mesh>
      ))}
      <mesh position={[0, nicheTop, -depth * 0.02]} castShadow receiveShadow>
        <boxGeometry args={[width, 0.03, depth * 0.9]} />
        <meshStandardMaterial color={color} emissive={emissive} />
      </mesh>
      <mesh position={[0, upperBottom + upperHeight / 2, -depth * 0.04]} castShadow receiveShadow>
        <boxGeometry args={[width, upperHeight, depth * 0.85]} />
        <meshStandardMaterial color={color} emissive={emissive} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={`upper-${side}`}>
          <mesh
            position={[side * width * 0.24, upperBottom + upperHeight * 0.5, depth * 0.39 + doorDepth / 2]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[width * 0.46, upperHeight * 0.9, doorDepth]} />
            <meshStandardMaterial color={color} emissive={emissive} />
          </mesh>
          <mesh
            position={[side * width * 0.04, upperBottom + upperHeight * 0.5, depth * 0.39 + doorDepth]}
            castShadow
          >
            <boxGeometry args={[0.02, upperHeight * 0.12, 0.02]} />
            <meshStandardMaterial color={handleColor} emissive={emissive} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

function CabinetGeometry({ width, height, depth, color, emissive }: { width: number; height: number; depth: number; color: string; emissive: string }) {
  const doorDepth = Math.max(0.03, depth * 0.05)
  return (
    <group>
      <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, height, depth]} />
        <meshStandardMaterial color={color} emissive={emissive} />
      </mesh>
      {[0.28, 0.76].map((level) => (
        <mesh key={level} position={[0, height * level, depth / 2 + doorDepth / 2]} castShadow receiveShadow>
          <boxGeometry args={[width * 0.92, height * 0.42, doorDepth]} />
          <meshStandardMaterial color={color} emissive={emissive} />
        </mesh>
      ))}
      {[0.28, 0.76].map((level) => (
        <mesh key={`handle-${level}`} position={[width * 0.34, height * level, depth / 2 + doorDepth]} castShadow>
          <boxGeometry args={[0.025, height * 0.12, 0.025]} />
          <meshStandardMaterial color="#74837f" emissive={emissive} />
        </mesh>
      ))}
    </group>
  )
}

function CountertopGeometry({ width, height, depth, color, emissive }: { width: number; height: number; depth: number; color: string; emissive: string }) {
  const slabHeight = Math.max(0.04, height * 0.07)
  const baseHeight = Math.max(0.1, height - slabHeight)
  const doorDepth = Math.max(0.02, depth * 0.04)
  return (
    <group>
      <mesh position={[0, baseHeight / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width * 0.96, baseHeight, depth * 0.9]} />
        <meshStandardMaterial color={color} emissive={emissive} />
      </mesh>
      <mesh position={[0, baseHeight + slabHeight / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, slabHeight, depth]} />
        <meshStandardMaterial color="#d7dbd8" emissive={emissive} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[side * width * 0.22, baseHeight * 0.55, depth * 0.45 + doorDepth / 2]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[width * 0.42, baseHeight * 0.72, doorDepth]} />
          <meshStandardMaterial color={color} emissive={emissive} />
        </mesh>
      ))}
    </group>
  )
}

function CustomFurnitureGeometry({ width, height, depth, color, emissive }: { width: number; height: number; depth: number; color: string; emissive: string }) {
  const doorDepth = Math.max(0.03, depth * 0.05)
  return (
    <group>
      <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, height, depth]} />
        <meshStandardMaterial color={color} emissive={emissive} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh
            position={[side * width * 0.23, height * 0.5, depth / 2 + doorDepth / 2]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[width * 0.44, height * 0.9, doorDepth]} />
            <meshStandardMaterial color={color} emissive={emissive} />
          </mesh>
          <mesh
            position={[side * width * 0.05, height * 0.5, depth / 2 + doorDepth]}
            castShadow
          >
            <boxGeometry args={[0.02, height * 0.12, 0.02]} />
            <meshStandardMaterial color="#74837f" emissive={emissive} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

function BathTubGeometry({ width, height, depth, color, emissive }: { width: number; height: number; depth: number; color: string; emissive: string }) {
  const outerDepth = depth * 0.9
  const shellDepth = depth * 0.55
  return (
    <group>
      <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, height, outerDepth]} />
        <meshStandardMaterial color={color} emissive={emissive} />
      </mesh>
      <mesh position={[0, height * 0.58, 0]} castShadow receiveShadow>
        <boxGeometry args={[width * 0.82, height * 0.74, shellDepth]} />
        <meshStandardMaterial color="#dfe8f3" emissive={emissive} />
      </mesh>
    </group>
  )
}

function GenericGeometry({ width, height, depth, color, emissive }: { width: number; height: number; depth: number; color: string; emissive: string }) {
  return (
    <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
      <boxGeometry args={[width, height, depth]} />
      <meshStandardMaterial color={color} emissive={emissive} />
    </mesh>
  )
}