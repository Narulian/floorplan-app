import type { ButtonHTMLAttributes, ReactNode } from 'react'
import Tooltip from './Tooltip'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode
  shortcut?: string
  tip?: string
  variant?: 'primary' | 'secondary' | 'icon'
}

export default function Button({
  children,
  className,
  shortcut,
  tip,
  variant = 'secondary',
  ...props
}: ButtonProps) {
  const button = (
    <button className={`button button-${variant}${className ? ` ${className}` : ''}`} {...props}>
      {children}
      {shortcut && <kbd>{shortcut}</kbd>}
    </button>
  )

  return tip ? <Tooltip id={props['aria-label'] ?? tip} content={tip}>{button}</Tooltip> : button
}
