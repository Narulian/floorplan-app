import { useEffect, useRef } from 'react'
import { PointerLockControls } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { PerspectiveCamera, Vector3 } from 'three'
import { resolveMovement, type SpawnPoint, type Wall } from '@floorplan/shared'
import { EYE_HEIGHT_M, FLOOR_SURFACE_Y } from './sceneConstants'

const WALK_SPEED_MPS = 1.4
const TURN_SPEED_RADIANS_PER_SECOND = 1.6
const MAX_PITCH_RADIANS = (80 * Math.PI) / 180
const FIRST_PERSON_NEAR_M = 0.2

interface FirstPersonViewProps {
  enabled: boolean
  spawnPoint: SpawnPoint | null
  centerX: number
  centerZ: number
  resetKey: number
  walls: Wall[]
}

function isTextEditingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
    || target.isContentEditable
    || target.closest('[contenteditable="true"]') !== null
}

export default function FirstPersonView({ enabled, spawnPoint, centerX, centerZ, resetKey, walls }: FirstPersonViewProps) {
  const { camera } = useThree()
  const pressedKeys = useRef(new Set<string>())
  const forward = useRef(new Vector3())
  const spawnX = spawnPoint ? spawnPoint.x - centerX : 0
  const spawnZ = spawnPoint ? spawnPoint.z - centerZ : 0

  useEffect(() => {
    const orbitalPosition = camera.position.clone()
    const orbitalQuaternion = camera.quaternion.clone()
    const orbitalRotationOrder = camera.rotation.order
    const orbitalNear = camera instanceof PerspectiveCamera ? camera.near : null

    camera.rotation.order = 'YXZ'
    camera.position.set(spawnX, FLOOR_SURFACE_Y + EYE_HEIGHT_M, spawnZ)
    camera.rotation.set(0, spawnPoint?.yaw ?? 0, 0, 'YXZ')
    if (camera instanceof PerspectiveCamera) {
      camera.near = FIRST_PERSON_NEAR_M
      camera.updateProjectionMatrix()
    }
    camera.updateMatrixWorld()

    return () => {
      camera.rotation.order = orbitalRotationOrder
      camera.position.copy(orbitalPosition)
      camera.quaternion.copy(orbitalQuaternion)
      if (camera instanceof PerspectiveCamera && orbitalNear !== null) {
        camera.near = orbitalNear
        camera.updateProjectionMatrix()
      }
      camera.updateMatrixWorld()
    }
  }, [camera, resetKey, spawnPoint?.yaw, spawnX, spawnZ])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!enabled || isTextEditingTarget(event.target)) return
      if (!event.key.startsWith('Arrow')) return
      event.preventDefault()
      pressedKeys.current.add(event.key)
    }
    const handleKeyUp = (event: KeyboardEvent) => pressedKeys.current.delete(event.key)
    const clearPressedKeys = () => pressedKeys.current.clear()

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    window.addEventListener('blur', clearPressedKeys)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
      window.removeEventListener('blur', clearPressedKeys)
      clearPressedKeys()
    }
  }, [enabled])

  useFrame((_, delta) => {
    camera.position.y = FLOOR_SURFACE_Y + EYE_HEIGHT_M
    if (!enabled) return

    let forwardInput = Number(pressedKeys.current.has('ArrowUp')) - Number(pressedKeys.current.has('ArrowDown'))
    let turnInput = Number(pressedKeys.current.has('ArrowLeft')) - Number(pressedKeys.current.has('ArrowRight'))
    const inputMagnitude = Math.hypot(forwardInput, turnInput)
    if (inputMagnitude > 1) {
      forwardInput /= inputMagnitude
      turnInput /= inputMagnitude
    }

    camera.rotation.y += turnInput * TURN_SPEED_RADIANS_PER_SECOND * delta
    if (forwardInput === 0) return

    camera.updateMatrixWorld()
    const forwardDirection = camera.getWorldDirection(forward.current)
    forwardDirection.y = 0
    if (forwardDirection.lengthSq() === 0) return
    forwardDirection.normalize()
    const distance = forwardInput * WALK_SPEED_MPS * delta
    const currentPosition = { x: camera.position.x + centerX, y: camera.position.z + centerZ }
    const nextPosition = resolveMovement(
      currentPosition,
      {
        x: currentPosition.x + forwardDirection.x * distance,
        y: currentPosition.y + forwardDirection.z * distance,
      },
      walls,
      0.25,
    )
    camera.position.x = nextPosition.x - centerX
    camera.position.z = nextPosition.y - centerZ
    camera.position.y = FLOOR_SURFACE_Y + EYE_HEIGHT_M
  })

  return (
    <PointerLockControls
      enabled={enabled}
      selector=".scene canvas"
      minPolarAngle={Math.PI / 2 - MAX_PITCH_RADIANS}
      maxPolarAngle={Math.PI / 2 + MAX_PITCH_RADIANS}
      pointerSpeed={0.8}
    />
  )
}
