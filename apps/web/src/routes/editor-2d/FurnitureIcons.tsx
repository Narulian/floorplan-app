import { Group, Line, Rect, Circle, Text as KonvaText } from 'react-konva'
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
  const width = item.size[0]
  const height = item.size[2]

  return (
    <Group>
      <Rect x={-width / 2} y={-height / 2} width={width} height={height} fill={item.color} stroke="#264d4a" strokeWidth={0.05} cornerRadius={0.12} />
      {children}
      {item.locked && (
        <KonvaText
          x={width / 2 - 0.22}
          y={-height / 2}
          width={0.22}
          height={0.22}
          text="🔒"
          fontSize={0.18}
          listening={false}
        />
      )}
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

  if (category.includes('estufa') || category.includes('stove') || category.includes('cocina a gas')) {
    return (
      <IconShell item={item}>
        {[-1, 1].flatMap((x) => [-1, 1].map((y) => (
          <Circle key={`${x}-${y}`} x={x * item.size[0] * 0.22} y={y * item.size[2] * 0.22} radius={Math.min(item.size[0], item.size[2]) * 0.1} fill="rgba(255,255,255,0.28)" stroke="#264d4a" strokeWidth={0.03} />
        )))}
      </IconShell>
    )
  }

  if (category.includes('microondas') || category.includes('microwave')) {
    return (
      <IconShell item={item}>
        <Rect x={-item.size[0] * 0.3} y={-item.size[2] * 0.24} width={item.size[0] * 0.6} height={item.size[2] * 0.48} fill="rgba(255,255,255,0.18)" stroke="#264d4a" strokeWidth={0.03} />
        <Line points={[item.size[0] * 0.12, -item.size[2] * 0.1, item.size[0] * 0.12, item.size[2] * 0.1]} stroke="#264d4a" strokeWidth={0.04} />
      </IconShell>
    )
  }

  if (category.includes('horno') || category.includes('oven')) {
    return (
      <IconShell item={item}>
        <Rect x={-item.size[0] * 0.32} y={-item.size[2] * 0.26} width={item.size[0] * 0.64} height={item.size[2] * 0.52} fill="rgba(255,255,255,0.16)" stroke="#264d4a" strokeWidth={0.03} />
        <Line points={[-item.size[0] * 0.22, 0, item.size[0] * 0.22, 0]} stroke="#264d4a" strokeWidth={0.04} />
      </IconShell>
    )
  }

  if (category.includes('fregadero') || category.includes('lavaplatos') || category.includes('sink')) {
    return (
      <IconShell item={item}>
        <Rect x={-item.size[0] * 0.32} y={-item.size[2] * 0.26} width={item.size[0] * 0.64} height={item.size[2] * 0.52} fill="rgba(255,255,255,0.22)" stroke="#264d4a" strokeWidth={0.03} cornerRadius={0.12} />
        <Circle x={0} y={item.size[2] * 0.12} radius={Math.min(item.size[0], item.size[2]) * 0.06} fill="#264d4a" />
      </IconShell>
    )
  }

  if (category.includes('campana') || category.includes('extractor') || category.includes('hood')) {
    return (
      <IconShell item={item}>
        <Line points={[-item.size[0] * 0.38, 0, item.size[0] * 0.38, 0]} stroke="#264d4a" strokeWidth={0.05} />
        <Line points={[0, -item.size[2] * 0.34, 0, 0]} stroke="#264d4a" strokeWidth={0.05} />
      </IconShell>
    )
  }

  if (category.includes('alacena') || category.includes('despensero') || category.includes('pantry')) {
    return (
      <IconShell item={item}>
        <Line points={[0, -item.size[2] * 0.4, 0, item.size[2] * 0.4]} stroke="#264d4a" strokeWidth={0.04} />
        <Line points={[-item.size[0] * 0.18, item.size[2] * 0.1, -item.size[0] * 0.06, item.size[2] * 0.1]} stroke="#264d4a" strokeWidth={0.04} />
        <Line points={[item.size[0] * 0.06, item.size[2] * 0.1, item.size[0] * 0.18, item.size[2] * 0.1]} stroke="#264d4a" strokeWidth={0.04} />
      </IconShell>
    )
  }

  if (category.includes('encimera') || category.includes('countertop') || category.includes('isla de cocina')) {
    return (
      <IconShell item={item}>
        <Rect x={-item.size[0] * 0.42} y={-item.size[2] * 0.34} width={item.size[0] * 0.84} height={item.size[2] * 0.68} fill="rgba(255,255,255,0.14)" stroke="#264d4a" strokeWidth={0.03} />
        <Line points={[-item.size[0] * 0.42, -item.size[2] * 0.08, item.size[0] * 0.42, -item.size[2] * 0.08]} stroke="#264d4a" strokeWidth={0.04} />
      </IconShell>
    )
  }

  if (category.includes('mueble') || category.includes('armario') || category.includes('gabinete')) {
    return (
      <IconShell item={item}>
        <Line points={[0, -item.size[2] * 0.42, 0, item.size[2] * 0.42]} stroke="#264d4a" strokeWidth={0.04} />
        <Line points={[-item.size[0] * 0.14, -item.size[2] * 0.08, -item.size[0] * 0.04, -item.size[2] * 0.08]} stroke="#264d4a" strokeWidth={0.04} />
        <Line points={[item.size[0] * 0.04, -item.size[2] * 0.08, item.size[0] * 0.14, -item.size[2] * 0.08]} stroke="#264d4a" strokeWidth={0.04} />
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

  if (category.includes('refrigerador') || category.includes('fridge')) {
    return (
      <IconShell item={item}>
        <Line points={[-item.size[0] * 0.38, -item.size[2] * 0.12, item.size[0] * 0.38, -item.size[2] * 0.12]} stroke="#264d4a" strokeWidth={0.04} />
        <Line points={[item.size[0] * 0.23, -item.size[2] * 0.38, item.size[0] * 0.23, -item.size[2] * 0.17]} stroke="#264d4a" strokeWidth={0.04} />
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

  if (category.includes('florero') || category.includes('vase') || category.includes('jarron') || category.includes('planta')) {
    const radius = Math.min(item.size[0], item.size[2]) * 0.3
    return (
      <IconShell item={item}>
        <Circle x={0} y={0} radius={radius} fill="rgba(255,255,255,0.3)" stroke="#264d4a" strokeWidth={0.04} />
        <Circle x={-radius * 0.35} y={-radius * 0.25} radius={radius * 0.28} fill="#d98fa7" stroke="#264d4a" strokeWidth={0.02} />
        <Circle x={radius * 0.35} y={radius * 0.2} radius={radius * 0.25} fill="#d98fa7" stroke="#264d4a" strokeWidth={0.02} />
        <Line points={[-radius, 0, radius, 0]} stroke="#264d4a" strokeWidth={0.03} />
      </IconShell>
    )
  }

  return (
    <IconShell item={item}>
      <KonvaText
        x={-item.size[0] / 2 + 0.03}
        y={-item.size[2] / 2 + 0.02}
        width={Math.max(0, item.size[0] - 0.06)}
        height={Math.max(0, item.size[2] - 0.04)}
        text={item.name}
        fontSize={Math.min(0.16, item.size[2] * 0.24)}
        fill="#264d4a"
        align="center"
        verticalAlign="middle"
        listening={false}
      />
    </IconShell>
  )
}
