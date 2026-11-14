import {
  detectRoomType,
  getRoomKindFromType,
  type FloorPlan,
  type Room,
} from '@floorplan/shared'
import type { SetStateAction } from 'react'

export interface ProjectState {
  floorPlan: FloorPlan
  hasUnsavedChanges: boolean
  past: FloorPlan[]
  future: FloorPlan[]
  currentProjectId: string | null
}

export type ProjectAction =
  | { type: 'update'; update: SetStateAction<FloorPlan> }
  | { type: 'commit'; update: SetStateAction<FloorPlan> }
  | { type: 'record'; snapshot: FloorPlan }
  | { type: 'setProjectId'; projectId: string }
  | { type: 'saved'; snapshot: FloorPlan; projectId: string }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'load'; floorPlan: FloorPlan; projectId: string | null }

export function projectReducer(state: ProjectState, action: ProjectAction): ProjectState {
  if (action.type === 'load') {
    return {
      floorPlan: action.floorPlan,
      hasUnsavedChanges: false,
      past: [],
      future: [],
      currentProjectId: action.projectId,
    }
  }
  if (action.type === 'record') {
    return { ...state, past: [...state.past, action.snapshot].slice(-100), future: [] }
  }
  if (action.type === 'setProjectId') {
    return { ...state, currentProjectId: action.projectId }
  }
  if (action.type === 'saved') {
    return state.floorPlan === action.snapshot
      ? { ...state, hasUnsavedChanges: false, currentProjectId: action.projectId }
      : state
  }
  if (action.type === 'undo') {
    const previous = state.past[state.past.length - 1]
    if (!previous) return state
    return {
      floorPlan: previous,
      hasUnsavedChanges: true,
      past: state.past.slice(0, -1),
      future: [...state.future, state.floorPlan],
      currentProjectId: state.currentProjectId,
    }
  }
  if (action.type === 'redo') {
    const next = state.future[state.future.length - 1]
    if (!next) return state
    return {
      floorPlan: next,
      hasUnsavedChanges: true,
      past: [...state.past, state.floorPlan].slice(-100),
      future: state.future.slice(0, -1),
      currentProjectId: state.currentProjectId,
    }
  }
  const floorPlan = typeof action.update === 'function' ? action.update(state.floorPlan) : action.update
  return floorPlan === state.floorPlan
    ? state
    : {
        floorPlan,
        hasUnsavedChanges: true,
        past: action.type === 'commit' ? [...state.past, state.floorPlan].slice(-100) : state.past,
        future: [],
        currentProjectId: state.currentProjectId,
      }
}

export function createEmptyFloorPlan(): FloorPlan {
  return {
    id: `project-${crypto.randomUUID()}`,
    name: 'Proyecto nuevo',
    level: 1,
    rooms: [],
    walls: [],
    wallHeightMeters: 2.3,
  }
}

function classifyRoom(room: Room): Room {
  const type = detectRoomType(room.furniture)
  return { ...room, type, kind: getRoomKindFromType(type) }
}

export function classifyPlan(floorPlan: FloorPlan): FloorPlan {
  return { ...floorPlan, rooms: floorPlan.rooms.map(classifyRoom) }
}
