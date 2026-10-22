import { useCallback, useEffect, useState } from 'react'
import { useMediaQuery } from './use-media-query'

export type ThemePreference = 'light' | 'dark' | 'system'

/** Also read by the inline script in index.html, which applies the theme before the first paint. */
export const THEME_STORAGE_KEY = 'raci-editor/ui/theme'

function readPreference(): ThemePreference {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY)
    return stored === 'light' || stored === 'dark' ? stored : 'system'
  } catch {
    return 'system'
  }
}

/**
 * Follows the OS by default; `toggle` switches to the other theme and remembers that override.
 * Toggling back to the OS theme removes the override again, so the app follows the OS once more.
 * Applied as `data-theme` on <html>.
 */
export function useTheme() {
  const [preference, setPreference] = useState(readPreference)
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)')
  const effective: 'light' | 'dark' = preference === 'system' ? (systemDark ? 'dark' : 'light') : preference

  useEffect(() => {
    const root = document.documentElement
    if (preference === 'system') delete root.dataset.theme
    else root.dataset.theme = preference
  }, [preference])

  const toggle = useCallback(() => {
    const next = effective === 'dark' ? 'light' : 'dark'
    const followsSystem = next === (systemDark ? 'dark' : 'light')
    setPreference(followsSystem ? 'system' : next)
    try {
      if (followsSystem) localStorage.removeItem(THEME_STORAGE_KEY)
      else localStorage.setItem(THEME_STORAGE_KEY, next)
    } catch {
      // The choice just isn't remembered.
    }
  }, [effective, systemDark])

  return { preference, effective, toggle }
}
