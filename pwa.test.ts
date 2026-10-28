import { describe, expect, it } from 'vitest'
import { ICONS, manifestSource, serviceWorkerSource } from './pwa.ts'

describe('manifestSource', () => {
  it('describes an installable app with its icons', () => {
    const manifest = JSON.parse(manifestSource({ name: 'Name', shortName: 'Kurz', description: 'Text' }))
    expect(manifest).toMatchObject({ name: 'Name', short_name: 'Kurz', display: 'standalone', start_url: './', scope: './', lang: 'de' })
    expect(manifest.icons).toHaveLength(ICONS.length)
    expect(manifest.icons.some((icon: { purpose?: string }) => icon.purpose === 'maskable')).toBe(true)
  })
})

describe('serviceWorkerSource', () => {
  it('precaches the start page and every built file under a cache named after the build', () => {
    const source = serviceWorkerSource(['./index.html', './assets/index-abc.js'], '42')
    expect(source).toContain('const CACHE = "vaebi-42"')
    expect(source).toContain('const PRECACHE = ["./","./index.html","./assets/index-abc.js"]')
    // Old builds are removed, the page is fetched network first.
    expect(source).toContain("key.startsWith('vaebi-') && key !== CACHE")
    expect(source).toContain("request.mode === 'navigate'")
    // Module scripts are requested with CORS; a "Vary: Origin" answer must still match the precache.
    expect(source).toContain('ignoreVary: true')
  })

  it('is plain JavaScript', () => {
    expect(() => new Function(serviceWorkerSource([], '1'))).not.toThrow()
  })
})
