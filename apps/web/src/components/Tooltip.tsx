import { useState, type ReactNode } from 'react'

interface TooltipProps {
  children: ReactNode
  content: string
  id: string
}

export default function Tooltip({ children, content, id }: TooltipProps) {
  const [visible, setVisible] = useState(() => !localStorage.getItem(`floorplan-tip-${id}`))

  function dismiss() {
    localStorage.setItem(`floorplan-tip-${id}`, 'seen')
    setVisible(false)
  }

  return (
    <span className="tooltip-wrap" onMouseEnter={dismiss} onFocus={dismiss}>
      {children}
      {visible && <span className="tooltip-bubble" role="tooltip">{content}</span>}
    </span>
  )
}
