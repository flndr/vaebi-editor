import { describe, expect, it } from 'vitest'
import { getTaskIssues } from '@/features/raci/raci.validation'
import type { RaciTask } from '@/features/raci/raci.types'
import { ANCHOR_TASK, SAMPLE } from '@/test/fixtures'
import { applyTool } from './playground'

const anchor = SAMPLE.sections.flatMap((section) => section.tasks).find((task) => task.title === ANCHOR_TASK)!
const empty: RaciTask = { id: 'RACI-09-001', title: 'Neue Aufgabe', assignments: {}, status: 'Entwurf' }

describe('applyTool', () => {
  it('toggles V and A into V/A and back', () => {
    const v = applyTool(empty, 'GF', 'V')
    expect(v.assignments.GF).toBe('V')
    const va = applyTool(v, 'GF', 'A')
    expect(va.assignments.GF).toBe('V/A')
    expect(applyTool(va, 'GF', 'V').assignments.GF).toBe('A')
    expect(applyTool(v, 'GF', 'V').assignments.GF).toBe('')
  })

  it('lets B and I replace the cell and toggle off', () => {
    const b = applyTool(applyTool(empty, 'MK', 'V'), 'MK', 'B')
    expect(b.assignments.MK).toBe('B')
    expect(applyTool(b, 'MK', 'B').assignments.MK).toBe('')
    expect(applyTool(b, 'MK', 'I').assignments.MK).toBe('I')
  })

  it('gives E to one role only and takes it back', () => {
    const gf = applyTool(anchor, 'GF', 'E')
    expect(gf.decisionAuthority).toBe('GF')
    expect(gf.assignments).toBe(anchor.assignments)
    expect(applyTool(gf, 'PL', 'E').decisionAuthority).toBe('PL')
    expect('decisionAuthority' in applyTool(gf, 'GF', 'E')).toBe(false)
  })

  it('clears value and E of a cell', () => {
    const cleared = applyTool(applyTool(anchor, 'GF', 'E'), 'GF', 'clear')
    expect(cleared.assignments.GF).toBe('')
    expect('decisionAuthority' in cleared).toBe(false)
    expect(cleared.assignments.PL).toBe(anchor.assignments.PL)
  })

  it('returns the task itself without effect', () => {
    expect(applyTool(empty, 'GF', 'clear')).toBe(empty)
  })

  it('feeds the editor rules: the anchor task is fine until its only A is gone', () => {
    expect(getTaskIssues(anchor, SAMPLE.roles)).toEqual([])
    expect(getTaskIssues(applyTool(anchor, 'PL', 'A'), SAMPLE.roles)).toEqual([{ kind: 'noA' }])
  })
})
