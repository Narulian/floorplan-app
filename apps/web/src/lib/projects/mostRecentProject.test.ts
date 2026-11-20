import { describe, expect, it } from 'vitest'
import { mostRecentProject } from './mostRecentProject'
import type { ProjectSummary } from './ProjectRepository'

function project(id: string, savedAt: string): ProjectSummary {
  return { id, name: id, savedAt }
}

describe('mostRecentProject', () => {
  it('devuelve null cuando no hay proyectos', () => {
    expect(mostRecentProject([])).toBeNull()
  })

  it('elige el proyecto guardado más recientemente', () => {
    const projects = [
      project('a', '2026-11-18T10:00:00.000Z'),
      project('b', '2026-11-19T10:00:00.000Z'),
      project('c', '2026-11-17T10:00:00.000Z'),
    ]
    expect(mostRecentProject(projects)?.id).toBe('b')
  })

  it('desempata por id para que el resultado sea estable', () => {
    const projects = [
      project('z', '2026-11-19T10:00:00.000Z'),
      project('a', '2026-11-19T10:00:00.000Z'),
    ]
    expect(mostRecentProject(projects)?.id).toBe('a')
  })

  it('no muta la lista de proyectos', () => {
    const projects = [project('a', '2026-11-18T10:00:00.000Z'), project('b', '2026-11-19T10:00:00.000Z')]
    mostRecentProject(projects)
    expect(projects.map((item) => item.id)).toEqual(['a', 'b'])
  })
})
