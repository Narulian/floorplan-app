// Persistencia local de proyectos (multi-proyecto) para el MVP.
// Se usa localStorage porque el backend todavía no existe (Hito 2). Cuando la API
// esté lista, este módulo se puede reemplazar por llamadas a /api/v1/projects
// sin tocar el resto del código.

import { getFloorNames, type FloorPlan } from '@floorplan/shared'

const STORAGE_KEY = 'floorplan.projects.v2'
const SCHEMA_VERSION = 2
const LEGACY_KEY = 'floorplan.autosave.v1'

export interface SavedProject {
  id: string
  name: string
  savedAt: string
  floorPlan: FloorPlan
}

interface ProjectsStore {
  version: number
  currentId: string | null
  projects: SavedProject[]
}

function emptyStore(): ProjectsStore {
  return { version: SCHEMA_VERSION, currentId: null, projects: [] }
}

function readStore(): ProjectsStore {
  try {
    // Migración desde el formato anterior (un solo proyecto).
    const legacy = window.localStorage.getItem(LEGACY_KEY)
    if (legacy) {
      try {
        const parsed = JSON.parse(legacy) as { version?: number; savedAt?: string; floorPlan?: FloorPlan }
        if (parsed?.floorPlan) {
          const migrated: SavedProject = {
            id: parsed.floorPlan.id || `project-${Date.now()}`,
            name: parsed.floorPlan.name || 'Proyecto migrado',
            savedAt: parsed.savedAt || new Date().toISOString(),
            floorPlan: parsed.floorPlan,
          }
          const store: ProjectsStore = { version: SCHEMA_VERSION, currentId: migrated.id, projects: [migrated] }
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store))
          window.localStorage.removeItem(LEGACY_KEY)
          return store
        }
      } catch {
        // ignorar legacy corrupto
      }
      window.localStorage.removeItem(LEGACY_KEY)
    }

    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return emptyStore()
    const parsed = JSON.parse(raw) as ProjectsStore
    if (!parsed || parsed.version !== SCHEMA_VERSION || !Array.isArray(parsed.projects)) return emptyStore()
    return { version: SCHEMA_VERSION, currentId: parsed.currentId ?? null, projects: parsed.projects }
  } catch (error) {
    console.warn('No se pudo leer los proyectos guardados:', error)
    return emptyStore()
  }
}

function writeStore(store: ProjectsStore): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store))
  } catch (error) {
    console.warn('No se pudo guardar los proyectos en localStorage:', error)
    throw error
  }
}

export function loadProjectsStore(): ProjectsStore {
  return readStore()
}

export function listProjects(): SavedProject[] {
  return readStore().projects.slice().sort((a, b) => (a.savedAt < b.savedAt ? 1 : -1))
}

export function getCurrentProjectId(): string | null {
  return readStore().currentId
}

export function getProject(id: string): SavedProject | null {
  return readStore().projects.find((p) => p.id === id) ?? null
}

export function setCurrentProjectId(id: string | null): void {
  const store = readStore()
  store.currentId = id
  try { writeStore(store) } catch { /* ignorar */ }
}

export function upsertProject(project: SavedProject): void {
  const store = readStore()
  const idx = store.projects.findIndex((p) => p.id === project.id)
  if (idx >= 0) store.projects[idx] = project
  else store.projects.push(project)
  if (!store.currentId) store.currentId = project.id
  writeStore(store)
}

export function deleteProject(id: string): void {
  const store = readStore()
  store.projects = store.projects.filter((p) => p.id !== id)
  if (store.currentId === id) {
    store.currentId = store.projects.length ? store.projects[0].id : null
  }
  writeStore(store)
}

export function renameProject(id: string, name: string): void {
  const store = readStore()
  const p = store.projects.find((x) => x.id === id)
  if (p) {
    p.name = name
    p.floorPlan = { ...p.floorPlan, name }
    writeStore(store)
  }
}

export function duplicateProjectAsFloorTwo(id: string): SavedProject | null {
  const store = readStore()
  const source = store.projects.find((project) => project.id === id)
  if (!source) return null

  const names = getFloorNames(source.name)
  source.name = names.firstFloorName
  source.floorPlan = { ...source.floorPlan, name: names.firstFloorName }

  const copyId = `project-${crypto.randomUUID()}`
  const copy: SavedProject = {
    id: copyId,
    name: names.secondFloorName,
    savedAt: new Date().toISOString(),
    floorPlan: {
      ...source.floorPlan,
      id: copyId,
      name: names.secondFloorName,
      level: 2,
    },
  }
  store.projects.push(copy)
  writeStore(store)
  return copy
}

export function clearAllProjects(): void {
  try { window.localStorage.removeItem(STORAGE_KEY) } catch { /* ignorar */ }
  try { window.localStorage.removeItem(LEGACY_KEY) } catch { /* ignorar */ }
}

export function hasSavedProjects(): boolean {
  try { return readStore().projects.length > 0 } catch { return false }
}