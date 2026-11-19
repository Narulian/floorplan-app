import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { joystickToMovement, type Point2D } from '@floorplan/shared'
import './touchControls.css'

interface TouchControlsProps {
  enabled: boolean
  showHint?: boolean
  onMovementChange: (movement: Point2D) => void
  onLook: (deltaX: number, deltaY: number) => void
  onTouchModeChange: (touchMode: boolean) => void
}

const JOYSTICK_RADIUS = 52
const JOYSTICK_DEAD_ZONE = 0.12
const EMPTY_MOVEMENT = { x: 0, y: 0 }

export default function TouchControls({
  enabled,
  showHint = true,
  onMovementChange,
  onLook,
  onTouchModeChange,
}: TouchControlsProps) {
  const [touchMode, setTouchMode] = useState(() => (
    typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches
  ))
  const [hintVisible, setHintVisible] = useState(true)
  const [thumbOffset, setThumbOffset] = useState({ x: 0, y: 0 })
  const joystickRef = useRef<HTMLDivElement>(null)
  const joystickPointerId = useRef<number | null>(null)
  const lookPointerId = useRef<number | null>(null)
  const previousLookPosition = useRef({ x: 0, y: 0 })

  useEffect(() => {
    const media = window.matchMedia('(pointer: coarse)')
    const updateTouchMode = () => {
      setTouchMode(media.matches)
      onTouchModeChange(media.matches)
    }
    const detectTouchPointer = (event: PointerEvent) => {
      if (event.pointerType !== 'touch') return
      event.preventDefault()
      setTouchMode(true)
      onTouchModeChange(true)
    }

    updateTouchMode()
    media.addEventListener('change', updateTouchMode)
    if (enabled) window.addEventListener('pointerdown', detectTouchPointer, true)
    return () => {
      media.removeEventListener('change', updateTouchMode)
      window.removeEventListener('pointerdown', detectTouchPointer, true)
    }
  }, [enabled, onTouchModeChange])

  useEffect(() => {
    if (!enabled || !touchMode || !showHint) {
      setHintVisible(false)
      return
    }
    setHintVisible(true)
    const timeout = window.setTimeout(() => setHintVisible(false), 3500)
    return () => window.clearTimeout(timeout)
  }, [enabled, showHint, touchMode])

  useEffect(() => {
    if (enabled) return
    joystickPointerId.current = null
    lookPointerId.current = null
    setThumbOffset({ x: 0, y: 0 })
    onMovementChange(EMPTY_MOVEMENT)
  }, [enabled, onMovementChange])

  const updateJoystick = (event: ReactPointerEvent<HTMLDivElement>) => {
    const bounds = joystickRef.current?.getBoundingClientRect()
    if (!bounds) return
    const rawX = event.clientX - (bounds.left + bounds.width / 2)
    const rawY = event.clientY - (bounds.top + bounds.height / 2)
    const distance = Math.hypot(rawX, rawY)
    const scale = distance > JOYSTICK_RADIUS ? JOYSTICK_RADIUS / distance : 1
    const x = rawX * scale
    const y = rawY * scale
    setThumbOffset({ x, y })
    onMovementChange(joystickToMovement(x, y, JOYSTICK_RADIUS, JOYSTICK_DEAD_ZONE))
  }

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'touch') return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    const target = event.target
    if (target instanceof Element && target.closest('[data-touch-joystick]')) {
      if (joystickPointerId.current !== null) return
      joystickPointerId.current = event.pointerId
      updateJoystick(event)
      return
    }
    if (lookPointerId.current !== null) return
    lookPointerId.current = event.pointerId
    previousLookPosition.current = { x: event.clientX, y: event.clientY }
  }

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerId === joystickPointerId.current) {
      event.preventDefault()
      updateJoystick(event)
      return
    }
    if (event.pointerId !== lookPointerId.current) return
    event.preventDefault()
    const deltaX = event.clientX - previousLookPosition.current.x
    const deltaY = event.clientY - previousLookPosition.current.y
    previousLookPosition.current = { x: event.clientX, y: event.clientY }
    onLook(deltaX, deltaY)
  }

  const handlePointerEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerId === joystickPointerId.current) {
      joystickPointerId.current = null
      setThumbOffset({ x: 0, y: 0 })
      onMovementChange(EMPTY_MOVEMENT)
    }
    if (event.pointerId === lookPointerId.current) lookPointerId.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  if (!enabled || !touchMode) return null

  return (
    <div
      className="touch-controls"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onContextMenu={(event) => event.preventDefault()}
    >
      {hintVisible && <div className="touch-controls-hint">Joystick: moverse · Arrastra: mirar</div>}
      <div className="touch-joystick" data-touch-joystick ref={joystickRef} role="group" aria-label="Joystick de movimiento">
        <span
          className="touch-joystick-thumb"
          style={{ transform: `translate(calc(-50% + ${thumbOffset.x}px), calc(-50% + ${thumbOffset.y}px))` }}
        />
      </div>
    </div>
  )
}