import { describe, expect, it } from 'vitest'
import { setAssignment, setCellState, toggleDecisionAuthority } from '@/features/raci/raci.operations'
import { getTaskIssues } from '@/features/raci/raci.validation'
import { ANCHOR_TASK } from '@/test/fixtures'
import { PLAYGROUND_START, SAMPLE, updatePlayground } from './sample'

const start = [...PLAYGROUND_START]
const anchor = start.find((task) => task.title === ANCHOR_TASK)!

describe('updatePlayground', () => {
  it('starts with the first tasks of Themenbereich 1 and a new, empty task', () => {
    expect(start.slice(0, 3)).toEqual(SAMPLE.sections[0]!.tasks.slice(0, 3))
    expect(start[3]).toMatchObject({ id: 'RACI-01-007', title: 'Neue Aufgabe', assignments: {} })
  })

  it('applies the editor’s operations to one cell', () => {
    const next = updatePlayground(start, (doc) => setCellState(doc, anchor.id, 'PL', 'V/A', true))
    const task = next.find((candidate) => candidate.id === anchor.id)!
    expect(task.assignments.PL).toBe('V/A')
    expect(task.decisionAuthority).toBe('PL')
    expect(getTaskIssues(task, SAMPLE.roles)).toEqual([{ kind: 'multipleV', roleIds: ['GF', 'PL'] }])
    // The other tasks stay as they were.
    expect(next[1]).toBe(start[1])
  })

  it('gives E to one role only', () => {
    const gf = updatePlayground(start, (doc) => toggleDecisionAuthority(doc, anchor.id, 'GF'))
    const mk = updatePlayground(gf, (doc) => toggleDecisionAuthority(doc, anchor.id, 'MK'))
    expect(mk.find((task) => task.id === anchor.id)!.decisionAuthority).toBe('MK')
  })

  it('returns the tasks themselves without effect', () => {
    expect(updatePlayground(start, (doc) => setAssignment(doc, anchor.id, 'GF', 'V'))).toBe(start)
  })
})
