import { useCallback, useState } from 'react'

export default function usePresentationMode() {
  const [isPresenting, setIsPresenting] = useState(false)
  const enter = useCallback(() => setIsPresenting(true), [])
  const exit = useCallback(() => setIsPresenting(false), [])

  return { isPresenting, enter, exit }
}