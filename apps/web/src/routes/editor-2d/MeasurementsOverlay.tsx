import { Group, Text } from 'react-konva'
import type { Point2D } from '../../data/exampleRoom'

interface MeasurementsOverlayProps {
  points: Point2D[]
  scale: number
}

export default function MeasurementsOverlay({ points, scale }: MeasurementsOverlayProps) {
  if (points.length < 2) return null

  return (
    <Group listening={false}>
      {points.map((point, index) => {
        const next = points[(index + 1) % points.length]
        const middleX = (point.x + next.x) / 2
        const middleY = (point.y + next.y) / 2
        const distance = Math.hypot(next.x - point.x, next.y - point.y)
        return (
          <Text
            key={`${index}-${point.x}-${point.y}`}
            x={middleX * scale - 28}
            y={middleY * scale - 23}
            width={56}
            align="center"
            text={`${distance.toFixed(2)} m`}
            fontSize={12}
            fontFamily="DM Sans, sans-serif"
            fill="#315f5a"
            padding={4}
          />
        )
      })}
    </Group>
  )
}
