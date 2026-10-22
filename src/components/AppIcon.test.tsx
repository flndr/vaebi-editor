import { render } from '@testing-library/react'
import colors from 'tailwindcss/colors'
import { describe, expect, it } from 'vitest'
import favicon from '@/assets/app-icon.svg?raw'
import { AppIcon } from './AppIcon'
import { APP_ICON_FILLS } from './raci-styles'
import type { ResponsibilityLetter } from './raci-styles'

const LETTERS = Object.keys(APP_ICON_FILLS) as ResponsibilityLetter[]

/** `fill-rose-500` → Tailwind's value, e.g. `oklch(64.5% 0.246 16.439)`. */
function tailwindColor(fillClass: string): string | undefined {
  const [, name = '', shade = ''] = /^fill-([a-z]+)-(\d+)$/.exec(fillClass) ?? []
  return (colors as unknown as Record<string, Record<string, string> | undefined>)[name]?.[shade]
}

/** The rules `.V { fill: … }` of a piece of CSS, by letter. */
function fills(css: string): Record<string, string | undefined> {
  return Object.fromEntries([...css.matchAll(/\.([VAEBI]) \{ fill: ([^}]+?) \}/g)].map((m) => [m[1], m[2]]))
}

describe('AppIcon', () => {
  it('draws the same shapes as the favicon', () => {
    const { container } = render(<AppIcon />)
    const shapes = (paths: Iterable<Element>, fillOf: (path: Element) => string | undefined) =>
      [...paths].map((path) => ({ d: path.getAttribute('d'), transform: path.getAttribute('transform'), fill: fillOf(path) }))
    const faviconPaths = new DOMParser().parseFromString(favicon, 'image/svg+xml').querySelectorAll('path')

    const icon = shapes(container.querySelectorAll('path'), (path) => path.getAttribute('class') ?? undefined)
    expect(icon).toHaveLength(LETTERS.length)
    expect(shapes(faviconPaths, (path) => APP_ICON_FILLS[path.getAttribute('class') as ResponsibilityLetter])).toEqual(
      icon,
    )
  })

  it('colors the favicon like APP_ICON_FILLS, with the dark colors for a dark browser', () => {
    const [, light = '', dark = ''] = /<style>([\s\S]*)@media \(prefers-color-scheme: dark\)([\s\S]*)<\/style>/.exec(favicon) ?? []
    for (const letter of LETTERS) {
      const [lightColor, darkColor] = APP_ICON_FILLS[letter].split(' dark:').map(tailwindColor)
      expect(lightColor, letter).toMatch(/^oklch/)
      expect(darkColor, `${letter} (dark)`).toMatch(/^oklch/)
      expect(fills(light)[letter], letter).toBe(lightColor)
      expect(fills(dark)[letter], `${letter} (dark)`).toBe(darkColor)
    }
  })
})
