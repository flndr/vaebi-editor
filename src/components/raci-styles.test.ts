import { describe, expect, it } from 'vitest'
import { cellOptionKey, combinationOf, lettersOf, statusStyle } from './raci-styles'

const dot = (statuses: string[], status: string) => statusStyle(statuses, status).dot

describe('statusStyle', () => {
  it('keeps meaning-bearing colors for well-known statuses regardless of their position', () => {
    const three = ['Entwurf', 'In Diskussion', 'Beschlossen']
    expect(three.map((s) => dot(three, s))).toEqual(['bg-slate-400', 'bg-amber-400', 'bg-emerald-500'])
    const four = ['Entwurf', 'In Diskussion', 'Abgestimmt', 'Beschlossen']
    expect(four.map((s) => dot(four, s))).toEqual(['bg-slate-400', 'bg-amber-400', 'bg-sky-500', 'bg-emerald-500'])
  })

  it('gives other statuses the remaining colors in list order', () => {
    const custom = ['Offen', 'In Diskussion', 'In Arbeit', 'Erledigt']
    expect(custom.map((s) => dot(custom, s))).toEqual(['bg-slate-400', 'bg-amber-400', 'bg-emerald-500', 'bg-sky-500'])
    expect(dot(['Entwurf', 'Archiviert'], 'Archiviert')).toBe('bg-amber-400')
  })

  it('shows statuses outside the list neutrally without a stripe', () => {
    expect(statusStyle(['Entwurf'], 'Alt')).toEqual({ dot: 'bg-slate-300 dark:bg-slate-600', stripe: '' })
  })
})

describe('letters of a cell', () => {
  it('splits the value into letters and adds E', () => {
    expect(lettersOf('V/A', true)).toEqual(['V', 'A', 'E'])
    expect(lettersOf('B', false)).toEqual(['B'])
    expect(lettersOf('', true)).toEqual(['E'])
    expect(lettersOf('', false)).toEqual([])
  })

  it('names the combination of V, A and E (B and I do not matter)', () => {
    expect(combinationOf(['V', 'A'])?.title).toBe('Verantwortet und führt aus')
    expect(combinationOf(['V', 'E'])?.text).toBe('Verantwortet das Ergebnis und trifft die benannte Entscheidung.')
    expect(combinationOf(['I', 'E'])).toBeUndefined()
    expect(combinationOf(['V'])).toBeUndefined()
  })

  it('marks the matching menu entry: combinations for V, A, V/A with E, the plain value otherwise', () => {
    expect(cellOptionKey('V', true)).toBe('V+E')
    expect(cellOptionKey('V/A', true)).toBe('V/A+E')
    expect(cellOptionKey('V/A', false)).toBe('V/A')
    expect(cellOptionKey('I', true)).toBe('I')
    expect(cellOptionKey('', false)).toBe('none')
    expect(cellOptionKey('', true)).toBe('none')
  })
})
