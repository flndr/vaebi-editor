import { useCallback, useState } from 'react'

/** A boolean UI preference kept in localStorage (per browser); falls back to memory only. */
export function usePersistentFlag(key: string, initial = false) {
  const [value, setValue] = useState(() => {
    try {
      const stored = localStorage.getItem(key)
      return stored === null ? initial : stored === '1'
    } catch {
      return initial
    }
  })
  const update = useCallback(
    (next: boolean) => {
      setValue(next)
      try {
        localStorage.setItem(key, next ? '1' : '0')
      } catch {
        // Preference just isn't remembered.
      }
    },
    [key],
  )
  return [value, update] as const
}
