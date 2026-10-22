import { beforeEach, describe, expect, it } from 'vitest'
import { SAMPLE_TEXT } from '@/test/fixtures'
import { MAX_VERSIONS, VERSIONS_KEY, loadVersions, rememberVersion, versionLabel } from './raci.versions'

const entry = (text = SAMPLE_TEXT, kind: 'export' | 'import' = 'export') => ({
  kind,
  fileName: 'website-relaunch.json',
  title: 'Website-Relaunch Musterfirma',
  text,
})

describe('remembered versions', () => {
  beforeEach(() => localStorage.clear())

  it('keeps exports and imports newest first, with date and kind', () => {
    rememberVersion(entry(SAMPLE_TEXT, 'import'), new Date(2026, 9, 20, 9, 5))
    rememberVersion(entry(`${SAMPLE_TEXT} `, 'export'), new Date(2026, 9, 21, 14, 32))
    const versions = loadVersions()
    expect(versions.map((version) => version.kind)).toEqual(['export', 'import'])
    expect(versionLabel(versions[0]!)).toBe('Export vom 21.10.2026, 14:32')
    expect(versionLabel(versions[1]!)).toBe('Import vom 20.10.2026, 09:05')
  })

  it('does not store the same content twice in a row and keeps only the last ten', () => {
    rememberVersion(entry(), new Date(2026, 9, 20))
    rememberVersion(entry(), new Date(2026, 9, 21))
    expect(loadVersions()).toHaveLength(1)
    for (let i = 0; i < MAX_VERSIONS + 3; i += 1) rememberVersion(entry(`${SAMPLE_TEXT}${i}`), new Date(2026, 9, 22, 10, i))
    const versions = loadVersions()
    expect(versions).toHaveLength(MAX_VERSIONS)
    expect(versions[0]!.text).toBe(`${SAMPLE_TEXT}${MAX_VERSIONS + 2}`)
  })

  it('drops the oldest versions when the storage is full', () => {
    rememberVersion(entry('a'), new Date(2026, 9, 20))
    rememberVersion(entry('b'), new Date(2026, 9, 21))
    const full = {
      getItem: (key: string) => localStorage.getItem(key),
      setItem: (key: string, value: string) => {
        if (JSON.parse(value).length > 2) throw new DOMException('full', 'QuotaExceededError')
        localStorage.setItem(key, value)
      },
    } as unknown as Storage
    const stored = rememberVersion(entry('c'), new Date(2026, 9, 22), full)
    expect(stored.map((version) => version.text)).toEqual(['c', 'b'])
  })

  it('ignores unreadable data and works without storage', () => {
    localStorage.setItem(VERSIONS_KEY, 'kaputt')
    expect(loadVersions()).toEqual([])
    localStorage.setItem(VERSIONS_KEY, JSON.stringify([{ id: 1 }, { ...entry(), id: 'x', savedAt: 'y' }]))
    expect(loadVersions()).toHaveLength(1)
    expect(rememberVersion(entry(), new Date(), null)).toEqual([])
  })
})
