import { describe, expect, it } from 'vitest'
import { NO_ACCOUNTABLE, NO_DECISION, filterTasks } from './raci.filter'
import { SAMPLE } from '@/test/fixtures'
import { duplicateTask, findTask, setAssignment, setDecisionAuthority, updateTask } from './raci.operations'
import type { RaciDocument, RaciTask } from './raci.types'
import {
  allTasks,
  countIncompleteBySection,
  describeTaskIssue,
  getTaskIssues,
  isAccountable,
  summarizeAccountability,
} from './raci.validation'

// RACI-01-001 (anchor): GF = V, PL = A (the only A), no E, status "Entwurf".
const doc = SAMPLE
const roles = doc.roles

/** How often each key occurs, e.g. tasks per status. */
function countBy<T>(items: readonly T[], key: (item: T) => string): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const item of items) counts[key(item)] = (counts[key(item)] ?? 0) + 1
  return counts
}

const ids = (tasks: readonly RaciTask[]) => tasks.map((t) => t.id)

describe('assignment check', () => {
  const task = (assignments: RaciTask['assignments'], extra: Partial<RaciTask> = {}): RaciTask => ({
    ...findTask(doc, 'RACI-01-001')!.task,
    assignments,
    ...extra,
  })

  it('finds no issues in the sample file', () => {
    expect(summarizeAccountability(allTasks(doc), roles)).toEqual({
      tasks: 0,
      noV: 0,
      multipleV: 0,
      noA: 0,
    })
  })

  it('flags tasks without V', () => {
    const next = setAssignment(doc, 'RACI-01-001', 'GF', 'B')
    expect(getTaskIssues(findTask(next, 'RACI-01-001')!.task, roles)).toEqual([{ kind: 'noV' }])
  })

  it('flags multiple roles with V, counting V/A as V', () => {
    const next = setAssignment(doc, 'RACI-01-001', 'DSB', 'V/A')
    expect(getTaskIssues(findTask(next, 'RACI-01-001')!.task, roles)).toEqual([
      { kind: 'multipleV', roleIds: ['GF', 'DSB'] },
    ])
    expect(summarizeAccountability(allTasks(next), roles)).toMatchObject({ tasks: 1, multipleV: 1 })
  })

  it('flags tasks without A (V/A counts as A)', () => {
    expect(getTaskIssues(task({ GF: 'V', PL: 'B' }), roles)).toEqual([{ kind: 'noA' }])
    expect(getTaskIssues(task({ GF: 'V/A' }), roles)).toEqual([])
    expect(getTaskIssues(task({ GF: 'V', PL: 'A', DSB: 'A' }), roles)).toEqual([])
    expect(getTaskIssues(task({}), roles)).toEqual([{ kind: 'noV' }, { kind: 'noA' }])
  })

  it('counts each kind and the tasks with at least one issue', () => {
    let next = setAssignment(doc, 'RACI-01-001', 'PL', '') // RACI-01-001: GF = V, no A left
    next = setDecisionAuthority(next, 'RACI-01-002', 'DSB') // E alone is never an issue
    next = setAssignment(next, 'RACI-01-002', 'DSB', 'V') // two V (GF already has V)
    next = setAssignment(next, 'RACI-01-002', 'PL', 'B') // … and no A
    expect(summarizeAccountability(allTasks(next), roles)).toEqual({ tasks: 2, noV: 0, multipleV: 1, noA: 2 })
    expect(getTaskIssues(findTask(next, 'RACI-01-002')!.task, roles).map(describeTaskIssue)).toEqual([
      'Mehrere ergebnisverantwortliche Rollen (V): GF, DSB',
      'Keine ausführende Rolle (A) zugeordnet',
    ])
  })

  it('counts incomplete tasks per section', () => {
    const counts = (next: typeof doc) => countIncompleteBySection(next.sections, roles)
    expect(Object.values(counts(doc))).toEqual(doc.sections.map(() => 0))
    let next = setAssignment(doc, 'RACI-01-001', 'PL', '') // S01: no A left
    next = setAssignment(next, 'RACI-01-002', 'PL', 'V') // S01: a second V
    next = setAssignment(next, 'RACI-03-001', 'RED', '') // S03: RED had V/A
    expect(counts(next)).toMatchObject({ S01: 2, S02: 0, S03: 1 })
  })
})

describe('filterTasks', () => {
  const all = { sectionId: null, query: '', show: 'all' } as const
  const total = allTasks(doc).length
  const found = (d: RaciDocument, filter: Partial<Parameters<typeof filterTasks>[1]>) =>
    filterTasks(d, { ...all, ...filter }).groups.flatMap((g) => ids(g.tasks))

  it('shows all sections and counts all tasks', () => {
    const result = filterTasks(doc, all)
    expect(result.groups).toHaveLength(doc.sections.length)
    expect(result.totalCount).toBe(total)
    expect(result.countsBySection.S02).toBe(doc.sections[1]!.tasks.length)
  })

  it('filters by section', () => {
    const result = filterTasks(doc, { ...all, sectionId: 'S03' })
    expect(result.groups.map((g) => g.section.id)).toEqual(['S03'])
    expect(result.groups[0]?.tasks).toHaveLength(doc.sections[2]!.tasks.length)
    expect(result.totalCount).toBe(total)
  })

  it('finds a task by its number or ID, only as a whole', () => {
    expect(found(doc, { query: '1.2' })).toEqual(['RACI-01-002'])
    expect(found(doc, { query: 'raci-03-004' })).toEqual(['RACI-03-004'])
    expect(found(doc, { query: 'raci-03' })).toEqual([])
    expect(found(doc, { query: '1.2 budget' })).toEqual(['RACI-01-002'])
    expect(found(doc, { query: '1.2 styleguide' })).toEqual([])
    // With a task 1.10, "1.1" still finds only 1.1.
    let many = doc
    while (!findTask(many, 'RACI-01-010')) many = duplicateTask(many, 'RACI-01-006')!.doc
    expect(found(many, { query: '1.1' })).toEqual(['RACI-01-001'])
    expect(found(many, { query: '1.10' })).toEqual(['RACI-01-010'])
  })

  it('searches title, outcome and description case-insensitively with all terms', () => {
    expect(found(doc, { query: 'BUDGET zeitplan' })).toEqual(['RACI-01-002'])
    // "Styleguide" is in the title of 2.3 and in the description of 2.4.
    expect(found(doc, { query: 'styleguide' })).toEqual(['RACI-02-003', 'RACI-02-004'])

    const described = updateTask(doc, 'RACI-04-002', { description: 'Enthält das Suchwort Quokka' })
    const withOutcome = updateTask(doc, 'RACI-05-004', { outcome: 'Ein Wombat-Bericht liegt vor' })
    expect(found(withOutcome, { query: 'wombat' })).toEqual(['RACI-05-004'])
    const result = filterTasks(described, { ...all, query: 'quokka' })
    expect(result.totalCount).toBe(1)
    expect(result.countsBySection.S04).toBe(1)
    expect(result.countsBySection.S01).toBe(0)
  })

  it('shows only incomplete tasks on request', () => {
    const next = setDecisionAuthority(setAssignment(doc, 'RACI-04-002', 'PL', 'V'), 'RACI-05-001', 'GF')
    expect(found(next, { show: 'incomplete' })).toEqual(['RACI-04-002'])
  })

  it('filters by one or more statuses and counts statuses in scope', () => {
    const next = updateTask(doc, 'RACI-01-001', { status: 'In Diskussion' })
    const tasks = allTasks(next)
    const discussion = filterTasks(next, { ...all, statuses: ['In Diskussion'] })
    expect(discussion.groups.flatMap((g) => ids(g.tasks))).toEqual(
      ids(tasks.filter((t) => t.status === 'In Diskussion')),
    )
    expect(discussion.countsBySection.S01).toBe(next.sections[0]!.tasks.filter((t) => t.status === 'In Diskussion').length)
    expect(discussion.countsByStatus).toEqual(countBy(tasks, (t) => t.status))

    const s01 = next.sections[0]!.tasks
    const two = filterTasks(next, { ...all, statuses: ['In Diskussion', 'Abgestimmt'], sectionId: 'S01' })
    expect(two.groups.flatMap((g) => ids(g.tasks))).toEqual(
      ids(s01.filter((t) => ['In Diskussion', 'Abgestimmt'].includes(t.status))),
    )
    expect(two.groups.flatMap((g) => ids(g.tasks))).toContain('RACI-01-001')
    expect(two.countsByStatus).toEqual(countBy(s01, (t) => t.status))
    expect(filterTasks(next, { ...all, statuses: [] }).totalCount).toBe(total)
  })

  it('keeps empty sections visible only while nothing is filtered', () => {
    const empty = { ...doc, sections: [...doc.sections, { id: 'S09', title: 'Leer', tasks: [] }] }
    expect(filterTasks(empty, all).groups.at(-1)).toMatchObject({ section: { id: 'S09' }, tasks: [] })
    expect(filterTasks(empty, { ...all, query: 'budget' }).groups.some((g) => g.section.id === 'S09')).toBe(false)
    expect(filterTasks(empty, { ...all, show: 'incomplete' }).groups).toHaveLength(0)
  })

  it('filters by the role with decision authority (E) and by tasks without E', () => {
    const next = setDecisionAuthority(doc, 'RACI-01-001', 'PL')
    const tasks = allTasks(next)
    expect(found(next, { decisions: ['PL'] })).toEqual(['RACI-01-001'])
    expect(found(next, { decisions: ['PL', 'DSB'] })).toEqual(
      ids(tasks.filter((t) => t.decisionAuthority === 'PL' || t.decisionAuthority === 'DSB')),
    )
    expect(found(next, { decisions: [NO_DECISION] })).toEqual(ids(tasks.filter((t) => !t.decisionAuthority)))
    const result = filterTasks(next, { ...all, sectionId: 'S01' })
    expect(result.countsByDecision).toEqual(countBy(next.sections[0]!.tasks, (t) => t.decisionAuthority ?? NO_DECISION))
    expect(result.countsByDecision.PL).toBe(1)
  })

  it('filters by the roles with V (V/A counts) and by tasks without V, together with the other filters', () => {
    const accountableFor = (...roleIds: string[]) =>
      ids(allTasks(doc).filter((t) => roleIds.some((roleId) => isAccountable(t.assignments[roleId]))))
    expect(found(doc, { accountables: ['GF'] })).toEqual(accountableFor('GF'))
    expect(found(doc, { accountables: ['GF', 'DSB'] })).toEqual(accountableFor('GF', 'DSB'))

    // RACI-01-001 loses its only V; RACI-01-002 gets a second one (GF already has V).
    let next = setAssignment(doc, 'RACI-01-001', 'GF', 'B')
    next = setAssignment(next, 'RACI-01-002', 'DSB', 'V/A')
    expect(found(next, { accountables: [NO_ACCOUNTABLE] })).toEqual(['RACI-01-001'])
    expect(found(next, { accountables: ['DSB'] })).toContain('RACI-01-002')
    expect(found(next, { accountables: ['GF'] })).toContain('RACI-01-002')
    const counts = filterTasks(next, { ...all, sectionId: 'S01' }).countsByAccountable
    expect(counts[NO_ACCOUNTABLE]).toBe(1)
    // Every task of S01 once, RACI-01-002 for both of its roles with V.
    expect(Object.values(counts).reduce((sum, count) => sum + count, 0)).toBe(next.sections[0]!.tasks.length + 1)

    const withE = setDecisionAuthority(next, 'RACI-01-002', 'DSB')
    expect(found(withE, { accountables: ['DSB'], decisions: ['DSB'] })).toEqual(
      ids(allTasks(withE).filter((t) => isAccountable(t.assignments.DSB) && t.decisionAuthority === 'DSB')),
    )
    expect(found(withE, { accountables: ['DSB'], decisions: ['DSB'] })).toContain('RACI-01-002')
  })

  it('does not change the document', () => {
    const before = structuredClone(doc)
    filterTasks(doc, { sectionId: 'S01', query: 'x', show: 'incomplete', statuses: ['Entwurf'] })
    expect(doc).toEqual(before)
  })
})
