export interface FloorNames {
  firstFloorName: string
  secondFloorName: string
}

export function getFloorNames(name: string): FloorNames {
  const trimmedName = name.trim()
  const baseName = trimmedName.replace(/\s+[—–-]\s+Piso\s+\d+$/i, '').trim() || trimmedName
  return {
    firstFloorName: `${baseName} — Piso 1`,
    secondFloorName: `${baseName} — Piso 2`,
  }
}
