import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { findSpawnPoint } from '@floorplan/shared'
import type { FloorPlan } from '@floorplan/shared'
import ErrorState from '../components/states/ErrorState'
import LoadingState from '../components/states/LoadingState'
import { ApiError } from '../lib/api/httpClient'
import { getSharedPlan, type SharedPlan } from '../lib/api/sharedPlanClient'
import Scene3D from './editor-3d/Scene3D'
import './sharedPlanScreen.css'

type LoadState =
  | { status: 'loading' }
  | { status: 'error'; message: string; code?: number }
  | { status: 'ready'; sharedPlan: SharedPlan }

const noop = () => undefined

export default function SharedPlanScreen() {
  const { token = '' } = useParams()
  const [attempt, setAttempt] = useState(0)
  const [loadState, setLoadState] = useState<LoadState>({ status: 'loading' })
  const [firstPerson, setFirstPerson] = useState(false)
  const [firstPersonResetKey, setFirstPersonResetKey] = useState(0)
  const [showRoomLabels, setShowRoomLabels] = useState(true)
  const originalTitle = useRef(document.title)

  useEffect(() => {
    const existingRobots = document.head.querySelector<HTMLMetaElement>('meta[name="robots"]')
    const previousRobotsContent = existingRobots?.content
    const robotsMeta = existingRobots ?? document.createElement('meta')
    robotsMeta.name = 'robots'
    robotsMeta.content = 'noindex'
    if (!existingRobots) document.head.append(robotsMeta)

    return () => {
      document.title = originalTitle.current
      if (existingRobots && previousRobotsContent !== undefined) {
        existingRobots.content = previousRobotsContent
      } else {
        robotsMeta.remove()
      }
    }
  }, [])

  useEffect(() => {
    let active = true
    setLoadState({ status: 'loading' })
    void getSharedPlan(token).then((sharedPlan) => {
      if (active) setLoadState({ status: 'ready', sharedPlan })
    }).catch((error: unknown) => {
      if (!active) return
      const apiError = error instanceof ApiError ? error : null
      setLoadState({
        status: 'error',
        message: apiError?.message ?? 'No pudimos cargar esta propiedad. Inténtalo nuevamente.',
        code: apiError?.status,
      })
    })
    return () => {
      active = false
    }
  }, [attempt, token])

  const sharedPlan = loadState.status === 'ready' ? loadState.sharedPlan : null
  useEffect(() => {
    document.title = `${sharedPlan?.project.name ?? 'Propiedad compartida'} | Floorplan Studio`
  }, [sharedPlan])

  const floorPlan = sharedPlan?.plan.data
  const spawnPoint = useMemo(() => floorPlan ? findSpawnPoint(floorPlan) : null, [floorPlan])
  const startFirstPerson = useCallback(() => {
    setFirstPerson(true)
    setFirstPersonResetKey((current) => current + 1)
  }, [])

  if (loadState.status === 'loading') {
    return <main className="shared-plan-state"><LoadingState message="Cargando propiedad…" /></main>
  }

  if (loadState.status === 'error') {
    return (
      <main className="shared-plan-state">
        <ErrorState
          message={loadState.message}
          status={loadState.code}
          onRetry={() => setAttempt((current) => current + 1)}
          onLogin={noop}
        />
      </main>
    )
  }

  const readyPlan: FloorPlan = loadState.sharedPlan.plan.data

  return (
    <main className="shared-plan-viewer">
      <header className="shared-plan-header">
        <div className="shared-plan-heading">
          <span>PROPIEDAD</span>
          <h1>{loadState.sharedPlan.project.name}</h1>
          <p>{loadState.sharedPlan.plan.name}</p>
        </div>
        <div className="shared-plan-controls" role="group" aria-label="Controles de visualización">
          <button type="button" aria-pressed={!firstPerson} onClick={() => setFirstPerson(false)}>Orbital</button>
          <button type="button" aria-pressed={firstPerson} onClick={startFirstPerson}>Primera persona</button>
          {firstPerson && <button type="button" onClick={startFirstPerson}>Volver al inicio</button>}
          <button
            type="button"
            aria-pressed={showRoomLabels}
            onClick={() => setShowRoomLabels((current) => !current)}
          >
            {showRoomLabels ? 'Etiquetas visibles' : 'Etiquetas ocultas'}
          </button>
        </div>
      </header>
      <section className="shared-plan-stage" aria-label={`Vista 3D de ${loadState.sharedPlan.project.name}`}>
        <Scene3D
          firstPerson={firstPerson}
          spawnPoint={spawnPoint}
          firstPersonResetKey={firstPersonResetKey}
          interactionEnabled={false}
          floorPlan={readyPlan}
          furnitureDragging={false}
          onFurnitureDraggingChange={noop}
          onFurnitureMoveStart={noop}
          onMoveFurniture={noop}
          onSelectFurniture={noop}
          selectedId={null}
          showRoomLabels={showRoomLabels}
          onSelectRoom={noop}
          selectedRoomId={null}
          onSelectWall={noop}
          selectedWallId={null}
          wallHeight={readyPlan.wallHeightMeters ?? 2.3}
          onTouchModeChange={noop}
        />
      </section>
    </main>
  )
}