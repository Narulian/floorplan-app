import { Group, Line, Rect, Circle } from 'react-konva'
import type { FurnitureItem } from '@floorplan/shared'

function normalizeName(value: string) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function IconShell({ item, children }: { item: FurnitureItem; children: React.ReactNode }) {
  const width = Math.max(0.5, item.size[0] * 0.8)
  const height = Math.max(0.4, item.size[2] * 0.8)

  return (
    <Group x={item.position[0]} y={item.position[2]} draggable={false}>
      <Rect x={-width / 2} y={-height / 2} width={width} height={height} fill={item.color} stroke="#264d4a" strokeWidth={0.05} cornerRadius={0.12} />
      {children}
    </Group>
  )
}

export default function FurnitureIcon({ item }: { item: FurnitureItem }) {
  const category = normalizeName(`${item.category} ${item.name}`)

  if (category.includes('cama') || category.includes('bed')) {
    return (
      <IconShell item={item}>
        <Rect x={-item.size[0] * 0.32} y={-item.size[2] * 0.18} width={item.size[0] * 0.64} height={item.size[2] * 0.32} fill="rgba(255,255,255,0.6)" stroke="#264d4a" strokeWidth={0.03} />
      </IconShell>
    )
  }

  if (category.includes('silla') || category.includes('chair')) {
    return (
      <IconShell item={item}>
        <Rect x={-item.size[0] * 0.28} y={-item.size[2] * 0.12} width={item.size[0] * 0.56} height={item.size[2] * 0.52} fill="rgba(255,255,255,0.22)" stroke="#264d4a" strokeWidth={0.03} />
        <Line points={[-item.size[0] * 0.24, -item.size[2] * 0.1, -item.size[0] * 0.24, -item.size[2] * 0.46]} stroke="#264d4a" strokeWidth={0.05} />
        <Line points={[item.size[0] * 0.24, -item.size[2] * 0.1, item.size[0] * 0.24, -item.size[2] * 0.46]} stroke="#264d4a" strokeWidth={0.05} />
      </IconShell>
    )
  }

  if (category.includes('sofa') || category.includes('sofá') || category.includes('living')) {
    return (
      <IconShell item={item}>
        <Rect x={-item.size[0] * 0.34} y={-item.size[2] * 0.18} width={item.size[0] * 0.68} height={item.size[2] * 0.3} fill="rgba(255,255,255,0.18)" stroke="#264d4a" strokeWidth={0.03} />
        <Line points={[-item.size[0] * 0.38, -item.size[2] * 0.05, -item.size[0] * 0.38, item.size[2] * 0.34]} stroke="#264d4a" strokeWidth={0.05} />
        <Line points={[item.size[0] * 0.38, -item.size[2] * 0.05, item.size[0] * 0.38, item.size[2] * 0.34]} stroke="#264d4a" strokeWidth={0.05} />
      </IconShell>
    )
  }

  if (category.includes('mesa') || category.includes('table') || category.includes('cocina')) {
    return (
      <IconShell item={item}>
        <Line points={[-item.size[0] * 0.2, -item.size[2] * 0.2, -item.size[0] * 0.2, item.size[2] * 0.2]} stroke="#264d4a" strokeWidth={0.05} />
        <Line points={[item.size[0] * 0.2, -item.size[2] * 0.2, item.size[0] * 0.2, item.size[2] * 0.2]} stroke="#264d4a" strokeWidth={0.05} />
        <Line points={[-item.size[0] * 0.2, -item.size[2] * 0.2, item.size[0] * 0.2, -item.size[2] * 0.2]} stroke="#264d4a" strokeWidth={0.05} />
        <Line points={[-item.size[0] * 0.2, item.size[2] * 0.2, item.size[0] * 0.2, item.size[2] * 0.2]} stroke="#264d4a" strokeWidth={0.05} />
      </IconShell>
    )
  }

  if (category.includes('tv') || category.includes('tele')) {
    return (
      <IconShell item={item}>
        <Rect x={-item.size[0] * 0.25} y={-item.size[2] * 0.2} width={item.size[0] * 0.5} height={item.size[2] * 0.4} fill="rgba(255,255,255,0.2)" stroke="#264d4a" strokeWidth={0.03} />
      </IconShell>
    )
  }

  if (category.includes('bano') || category.includes('bañ') || category.includes('inodoro') || category.includes('ducha')) {
    return (
      <IconShell item={item}>
        <Rect x={-item.size[0] * 0.2} y={-item.size[2] * 0.15} width={item.size[0] * 0.4} height={item.size[2] * 0.3} fill="rgba(255,255,255,0.18)" stroke="#264d4a" strokeWidth={0.03} cornerRadius={0.18} />
      </IconShell>
    )
  }

  return (
    <IconShell item={item}>
      <Circle x={0} y={0} radius={Math.min(item.size[0], item.size[2]) * 0.16} fill="rgba(255,255,255,0.18)" stroke="#264d4a" strokeWidth={0.04} />
    </IconShell>
  )
}
