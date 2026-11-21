import type { FurnitureItem } from './exampleFloorPlan.js'

export function normalizeFurnitureText(value: string) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

export function detectRoomType(furniture: FurnitureItem[]): string {
  if (!furniture.length) return 'Habitación'

  const normalized = furniture.map((item) => normalizeFurnitureText(`${item.category} ${item.name} ${item.id}`))
  const joined = normalized.join(' ')

  const hasToilet = /(inodoro|wc|toilet|water closet|lavamanos|lavabo)/.test(joined)
  const hasShower = /(ducha|shower|bañera|banera|banyera|bañera|bathtub)/.test(joined)
  const hasBath = hasToilet || hasShower
  if (hasBath) return 'Baño'

  const hasBed = /(cama|bed|matrimonio|individual|cama matrimonial|cama individual)/.test(joined)
  if (hasBed) return 'Dormitorio'

  const hasKitchen = /(refrigerador|frigorifico|estufa|horno|cocina|lavaplatos|refrigerator|oven|sink|fregadero)/.test(joined)
  if (hasKitchen) return 'Cocina'

  const hasLiving = /(sofa|sofá|sala|living|tv|television|televisor|comedor)/.test(joined)
  if (hasLiving) return 'Living'

  const chairCount = furniture.filter((item) => /(silla|chair|butaca)/.test(normalizeFurnitureText(`${item.category} ${item.name} ${item.id}`))).length
  const hasTable = /(mesa|table|comedor)/.test(joined)
  if (hasTable && chairCount >= 4) return 'Comedor'

  const hasDesk = /(escritorio|desk|workstation|mesa de trabajo)/.test(joined)
  if (hasDesk && chairCount > 0) return 'Oficina'

  return 'Habitación'
}

export function getRoomKindFromType(roomType: string): 'living' | 'bedroom' | 'bathroom' | 'kitchen' | 'other' {
  const normalized = roomType.toLowerCase()
  if (normalized.includes('baño') || normalized.includes('bath')) return 'bathroom'
  if (normalized.includes('dormitorio') || normalized.includes('bedroom')) return 'bedroom'
  if (normalized.includes('cocina') || normalized.includes('kitchen')) return 'kitchen'
  if (normalized.includes('living') || normalized.includes('comedor') || normalized.includes('oficina')) return 'living'
  return 'other'
}
