import type { FloorPlan } from '@floorplan/shared'
import { getFloorNames, validateName } from '@floorplan/shared'
import { ApiError, apiRequest } from '../api/httpClient'
import type { ProjectRepository, ProjectSummary, SavedProject } from './ProjectRepository'

const MAX_PLAN_BODY_BYTES = 1_000_000

interface ApiProject {
  id: string
  name: string
  createdAt: string
  updatedAt: string
  plans?: ApiPlanSummary[]
}

interface ApiPlanSummary {
  id: string
  name: string
  projectId: string
  createdAt: string
  updatedAt: string
}

interface ApiPlan extends ApiPlanSummary {
  data: unknown
}

interface ProjectListResponse {
  projects: ApiProjectListEntry[]
}

interface ApiProjectListEntry extends ApiProject {
  _count?: { plans: number }
}

interface ProjectResponse {
  project: ApiProject
}

interface PlanResponse {
  plan: ApiPlan
}

interface PlanSummaryResponse {
  plan: ApiPlanSummary
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isPlanSummary(value: unknown): value is ApiPlanSummary {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.projectId === 'string' &&
    typeof value.createdAt === 'string' &&
    typeof value.updatedAt === 'string'
  )
}

function isProject(value: unknown): value is ApiProject {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.createdAt === 'string' &&
    typeof value.updatedAt === 'string' &&
    (value.plans === undefined || (Array.isArray(value.plans) && value.plans.every(isPlanSummary)))
  )
}

function isProjectListResponse(value: unknown): value is ProjectListResponse {
  return (
    isRecord(value) &&
    Array.isArray(value.projects) &&
    value.projects.every(isProjectListEntry)
  )
}

function isProjectListEntry(value: unknown): value is ApiProjectListEntry {
  if (!isRecord(value)) return false
  const count = value._count
  return (
    isProject(value) &&
    value.plans === undefined &&
    (count === undefined || (isRecord(count) && typeof count.plans === 'number'))
  )
}

function isProjectResponse(value: unknown): value is ProjectResponse {
  return isRecord(value) && isProject(value.project)
}

function isPlanResponse(value: unknown): value is PlanResponse {
  return (
    isRecord(value) &&
    isRecord(value.plan) &&
    isPlanSummary(value.plan) &&
    'data' in value.plan
  )
}

function isPlanSummaryResponse(value: unknown): value is PlanSummaryResponse {
  return isRecord(value) && isPlanSummary(value.plan)
}

function isFloorPlan(value: unknown): value is FloorPlan {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.level === 'number' &&
    Array.isArray(value.rooms) &&
    Array.isArray(value.walls)
  )
}

function inferLevel(name: string): number {
  const match = name.match(/[—–-]\s*Piso\s+(\d+)$/i)
  if (!match) return 1
  const level = Number(match[1])
  return Number.isSafeInteger(level) && level > 0 ? level : 1
}

function toSummary(project: ApiProject): ProjectSummary {
  return {
    id: project.id,
    name: project.name,
    savedAt: project.updatedAt,
  }
}

function assertValidName(name: string): string {
  const validationError = validateName(name)
  if (validationError) throw new ApiError(400, validationError)
  return name.trim()
}

function assertPlanSize(floorPlan: FloorPlan): void {
  const payload = JSON.stringify({ name: floorPlan.name, data: floorPlan })
  if (new TextEncoder().encode(payload).byteLength > MAX_PLAN_BODY_BYTES) {
    throw new ApiError(413, 'El plano supera el tamaño máximo permitido por el servicio.')
  }
}

function emptyPlan(project: ApiProject): FloorPlan {
  return {
    id: project.id,
    name: project.name,
    level: inferLevel(project.name),
    rooms: [],
    walls: [],
    wallHeightMeters: 2.3,
  }
}

export class ApiProjectRepository implements ProjectRepository {
  private readonly planIds = new Map<string, string>()

  async list(): Promise<ProjectSummary[]> {
    const response = await apiRequest('/api/v1/projects', isProjectListResponse)
    return response.projects.map(toSummary)
  }

  async get(id: string): Promise<SavedProject | null> {
    const response = await apiRequest(
      `/api/v1/projects/${encodeURIComponent(id)}`,
      isProjectResponse,
    )
    const project = response.project
    const planSummary = project.plans?.[0]
    if (!planSummary) {
      return { ...toSummary(project), floorPlan: emptyPlan(project) }
    }

    this.planIds.set(project.id, planSummary.id)
    const planResponse = await apiRequest(
      `/api/v1/plans/${encodeURIComponent(planSummary.id)}`,
      isPlanResponse,
    )
    if (!isFloorPlan(planResponse.plan.data)) {
      throw new ApiError(200, 'El plano guardado no tiene un formato que la aplicación pueda abrir.')
    }
    const floorPlan: FloorPlan = {
      ...planResponse.plan.data,
      id: planResponse.plan.data.id,
      name: project.name,
      level: inferLevel(project.name),
    }
    return { ...toSummary(project), floorPlan }
  }

  async create(floorPlan: FloorPlan): Promise<SavedProject> {
    const name = assertValidName(floorPlan.name)
    assertPlanSize(floorPlan)
    const projectResponse = await apiRequest('/api/v1/projects', isProjectResponse, {
      method: 'POST',
      body: { name },
    })
    const project = projectResponse.project
    try {
      const planResponse = await apiRequest('/api/v1/projects/' + encodeURIComponent(project.id) + '/plans', isPlanSummaryResponse, {
        method: 'POST',
        body: { name, data: floorPlan },
      })
      this.planIds.set(project.id, planResponse.plan.id)
      return {
        ...toSummary(project),
        savedAt: planResponse.plan.updatedAt,
        floorPlan,
      }
    } catch (error) {
      try {
        await apiRequest(`/api/v1/projects/${encodeURIComponent(project.id)}`, isNoContent, {
          method: 'DELETE',
        })
      } catch {
        throw new ApiError(
          500,
          'El proyecto se creó, pero no pudimos guardar su plano ni limpiar el proyecto incompleto.',
        )
      }
      throw error
    }
  }

  async save(id: string, floorPlan: FloorPlan): Promise<SavedProject> {
    const name = assertValidName(floorPlan.name)
    assertPlanSize(floorPlan)
    let planId = this.planIds.get(id)
    if (!planId) {
      const projectResponse = await apiRequest(
        `/api/v1/projects/${encodeURIComponent(id)}`,
        isProjectResponse,
      )
      const existingPlan = projectResponse.project.plans?.[0]
      if (existingPlan) {
        planId = existingPlan.id
        this.planIds.set(id, planId)
      } else {
        const created = await apiRequest(
          `/api/v1/projects/${encodeURIComponent(id)}/plans`,
          isPlanSummaryResponse,
          { method: 'POST', body: { name, data: floorPlan } },
        )
        planId = created.plan.id
        this.planIds.set(id, planId)
        return {
          id,
          name,
          savedAt: created.plan.updatedAt,
          floorPlan,
        }
      }
    }
    const response = await apiRequest(
      `/api/v1/plans/${encodeURIComponent(planId)}`,
      isPlanSummaryResponse,
      { method: 'PATCH', body: { name, data: floorPlan } },
    )
    return {
      id,
      name,
      savedAt: response.plan.updatedAt,
      floorPlan,
    }
  }

  async rename(id: string, name: string): Promise<ProjectSummary> {
    const normalizedName = assertValidName(name)
    const response = await apiRequest(
      `/api/v1/projects/${encodeURIComponent(id)}`,
      isProjectResponse,
      { method: 'PATCH', body: { name: normalizedName } },
    )
    return toSummary(response.project)
  }

  async delete(id: string): Promise<void> {
    await apiRequest(`/api/v1/projects/${encodeURIComponent(id)}`, isNoContent, {
      method: 'DELETE',
    })
    this.planIds.delete(id)
  }
}

function isNoContent(value: unknown): value is void {
  return value === undefined
}
