import { describe, expect, it } from 'vitest'
import { SAMPLE } from '@/test/fixtures'
import { setAssignment, setDecisionAuthority } from './raci.operations'
import { computeRoleStats, lettersOf, roleLetters, roleTasksByLetter, sectionLetterCounts } from './raci.roles'
import { allTasks } from './raci.validation'

const doc = SAMPLE
const total = allTasks(doc).length

describe('letters of a role in a task', () => {
  it('splits the value and adds E for the decision authority', () => {
    expect(lettersOf('V/A', true)).toEqual(['V', 'A', 'E'])
    expect(lettersOf('', false)).toEqual([])
    const task = setDecisionAuthority(doc, 'RACI-01-001', 'UX').sections[0]!.tasks[0]!
    expect(roleLetters(task, 'GF')).toEqual(['V']) // RACI-01-001: GF = V
    expect(roleLetters(task, 'UX')).toEqual(['I', 'E'])
    expect(roleLetters(task, 'XYZ')).toEqual([])
  })
})

describe('computeRoleStats', () => {
  it('counts letters and involvement of every role in the sample', () => {
    const stats = computeRoleStats(allTasks(doc), doc.roles)
    expect(Object.keys(stats)).toEqual(['GF', 'PL', 'MK', 'RED', 'UX', 'DEV', 'DSB'])
    // PL has V/A in three tasks: they count for V and for A; the involvement counts each task once.
    expect(stats.PL).toEqual({
      letters: { V: 6, A: 8, E: 0, B: 6, I: 20 },
      involvement: { V: 6, A: 5, E: 0, B: 6, I: 20, none: 0 },
      working: 11,
      total,
    })
    expect(stats.DEV!.working).toBe(14)
    // DSB decides 4.6 (where MK has V) and 5.2 (where DSB has V itself).
    expect(stats.DSB!.involvement).toMatchObject({ V: 5, A: 0, E: 1 })
    for (const role of Object.values(stats)) {
      expect(Object.values(role.involvement).reduce((sum, n) => sum + n, 0)).toBe(total)
    }
  })

  it('counts E and tasks without any assignment', () => {
    let next = setDecisionAuthority(doc, 'RACI-01-002', 'DSB') // DSB = I there
    next = setAssignment(next, 'RACI-01-003', 'DSB', '')
    const stats = computeRoleStats(next.sections[0]!.tasks, next.roles).DSB!
    expect(stats.letters.E).toBe(1)
    expect(stats.involvement.E).toBe(1) // E is stronger than I
    expect(stats.involvement.none).toBe(1)
    expect(stats.total).toBe(next.sections[0]!.tasks.length)
  })

  it('handles no tasks and no roles', () => {
    expect(computeRoleStats([], doc.roles).GF).toMatchObject({ working: 0, total: 0 })
    expect(computeRoleStats(allTasks(doc), [])).toEqual({})
  })
})

describe('roleTasksByLetter', () => {
  it('lists the tasks of a role per letter in document order, V/A under both', () => {
    const byLetter = roleTasksByLetter(doc.sections, 'PL')
    expect(byLetter.V).toHaveLength(6)
    expect(byLetter.A).toHaveLength(8)
    expect(byLetter.V[0]).toMatchObject({ section: { id: 'S01' }, task: { id: 'RACI-01-003' }, letters: ['V', 'A'] })
    const both = byLetter.V.filter((entry) => entry.letters.includes('A')).map((entry) => entry.task.id)
    expect(both).toHaveLength(3)
    expect(byLetter.A.map((entry) => entry.task.id)).toEqual(expect.arrayContaining(both))
    expect(roleTasksByLetter([doc.sections[0]!], 'PL').V.every((entry) => entry.section.id === 'S01')).toBe(true)
  })
})

describe('sectionLetterCounts', () => {
  it('counts per Themenbereich and role how many tasks have the letter', () => {
    const rows = sectionLetterCounts(doc.sections, doc.roles, 'V')
    expect(rows.map((row) => row.section.id)).toEqual(['S01', 'S02', 'S03', 'S04', 'S05', 'S06'])
    expect(rows[0]!.counts).toEqual({ GF: 2, PL: 4, MK: 0, RED: 0, UX: 0, DEV: 0, DSB: 0 })
    expect(rows[3]!.counts.DEV).toBe(6)
    // Every task has exactly one V.
    for (const row of rows) {
      expect(Object.values(row.counts).reduce((sum, n) => sum + n, 0)).toBe(row.section.tasks.length)
    }
    expect(sectionLetterCounts(doc.sections, doc.roles, 'E')[0]!.counts).toMatchObject({ GF: 2, PL: 0 })
  })
})
