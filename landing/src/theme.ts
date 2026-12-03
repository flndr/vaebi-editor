import { createContext, useContext } from 'react'

/**
 * The page's light/dark theme, read once in `Landing` (the app's `useTheme`, same stored choice)
 * and shared, so the switch in the header reaches every screenshot at once.
 */
export interface LandingTheme {
  effective: 'light' | 'dark'
  toggle: () => void
}

export const ThemeContext = createContext<LandingTheme>({ effective: 'light', toggle: () => {} })

export const useLandingTheme = () => useContext(ThemeContext)
