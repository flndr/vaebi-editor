import { describe, expect, it } from 'vitest'
import { appVersionText } from './app-name'

describe('appVersionText', () => {
  it('names the release build and its date, or the development state', () => {
    expect(appVersionText('12', '2026-10-22T08:30:00Z')).toBe('Build 12 vom 22.10.2026')
    expect(appVersionText('12', 'kaputt')).toBe('Build 12')
    expect(appVersionText('', '2026-10-22T08:30:00Z')).toBe('Entwicklungsstand')
    expect(appVersionText()).toBe('Entwicklungsstand') // tests run without a release build number
  })
})
