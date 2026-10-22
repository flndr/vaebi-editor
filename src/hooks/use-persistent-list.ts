import { useCallback, useState } from 'react'

function read(key: string): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    return Array.isArray(parsed) ? parsed.filter((entry): entry is string => typeof entry === 'string') : []
  } catch {
    return []
  }
}

/** A list of strings kept in localStorage (per browser), e.g. folded Themenbereiche; falls back to memory only. */
export function usePersistentList(key: string) {
  const [value, setValue] = useState<string[]>(() => read(key))
  const update = useCallback(
    (next: string[] | ((current: string[]) => string[])) => {
      setValue((current) => {
        const resolved = typeof next === 'function' ? next(current) : next
        try {
          localStorage.setItem(key, JSON.stringify(resolved))
        } catch {
          // Preference just isn't remembered.
        }
        return resolved
      })
    },
    [key],
  )
  return [value, update] as const
}
