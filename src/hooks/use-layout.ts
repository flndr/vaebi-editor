import { useMediaQuery } from './use-media-query'

export type Layout = 'phone' | 'tablet' | 'desktop'

/**
 * Phone below 768 px (stacked rows, bottom tab bar, sheets from below), tablet up to 1279 px (denser
 * table, sidebar rail, sheets from the right), desktop from 1280 px (panels side by side).
 */
export function useLayout(): Layout {
  const isWide = useMediaQuery('(min-width: 1280px)')
  const isMedium = useMediaQuery('(min-width: 768px)')
  return isWide ? 'desktop' : isMedium ? 'tablet' : 'phone'
}
