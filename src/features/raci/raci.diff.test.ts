import { describe, expect, it } from 'vitest'
import { SAMPLE } from '@/test/fixtures'
import {
  compareDocuments,
  countChanges,
  describeDocumentChange,
  describeRoleDiff,
  describeSectionDiff,
  describeTaskChange,
  describeTaskHolders,
  summarize,
} from './raci.diff'
import type { TaskDiff } from './raci.diff'
import { renumber } from './raci.numbering'
import {
  addTask,
  deleteTask,
  moveTask,
  placeTask,
  setAssignment,
  setDecisionAuthority,
  updateTask,
} from './raci.operations'
import { addRole, addSection, deleteRole, updateDocumentMeta, updateRole, updateSection } from './raci.structure'

const doc = SAMPLE

const changesOf = (diff: TaskDiff | undefined) => (diff?.kind === 'changed' ? diff.changes : [])

describe('compareDocuments', () => {
  it('finds nothing between identical versions', () => {
    const comparison = compareDocuments(doc, structuredClone(doc))
    expect(countChanges(comparison)).toBe(0)
    expect(comparison.tasks).toEqual([])
  })

  it('lists changed assignments, decision, status and texts of a task', () => {
    let next = setAssignment(doc, 'RACI-01-004', 'MK', 'B') // was A
    next = setAssignment(next, 'RACI-01-004', 'RED', 'I') // was empty
    next = setDecisionAuthority(next, 'RACI-01-004', 'DSB') // was GF
    next = updateTask(next, 'RACI-01-004', { status: 'Beschlossen', title: 'Agentur auswählen', outcome: 'Vertrag unterschrieben' })
    const comparison = compareDocuments(doc, next)
    expect(comparison.tasks).toHaveLength(1)
    const diff = comparison.tasks[0]!
    expect(diff).toMatchObject({ kind: 'changed', task: { id: 'RACI-01-004', number: '1.4', title: 'Agentur auswählen' } })
    expect(changesOf(diff).map((change) => describeTaskChange(change, comparison.roleNames))).toEqual([
      'Bezeichnung: „Dienstleister auswählen“ → „Agentur auswählen“',
      'Ergebnis ergänzt: „Vertrag unterschrieben“',
      'Status: In Diskussion → Beschlossen',
      'Marketing berät jetzt (vorher: führt aus)',
      'Redaktion wird jetzt informiert (vorher: nicht beteiligt)',
      'Entscheidet jetzt: Datenschutz (vorher: Geschäftsführung)',
    ])
    expect(summarize(comparison)).toMatchObject({ changedTasks: 1, assignments: 2, decisions: 1, statuses: 1, texts: 2 })
  })

  it('reports added, removed and moved tasks; removed ones at their former place', () => {
    let next = must(addTask(doc, { sectionId: 'S02', title: 'Startseite testen' })).doc
    next = must(deleteTask(next, 'RACI-01-005')).doc
    next = moveTask(next, 'RACI-03-002', 'S06')
    const comparison = compareDocuments(doc, next)
    expect(comparison.tasks.map((diff) => [diff.kind, diff.task.number])).toEqual([
      ['removed', '1.5'],
      ['added', '2.8'],
      ['changed', '3.2'],
    ])
    expect(describeTaskChange(changesOf(comparison.tasks[2])[0]!, comparison.roleNames)).toBe(
      'Verschoben von „3 Inhalte“ nach „6 Launch und Betrieb“',
    )
    expect(summarize(comparison)).toMatchObject({ addedTasks: 1, removedTasks: 1, moved: 1 })
  })

  it('ignores new numbers and a new order, matching tasks by their title', () => {
    const reordered = placeTask(doc, 'RACI-01-003', 'S01', 0)
    const renumbered = renumber(reordered).doc
    expect(renumbered.sections[0]!.tasks[0]!.id).toBe('RACI-01-001') // now the former 1.3
    expect(countChanges(compareDocuments(doc, renumbered))).toBe(0)
  })

  it('follows a changed role abbreviation instead of reporting every cell', () => {
    const next = updateRole(doc, 'GF', { id: 'CEO', name: 'Geschäftsführung', description: doc.roles[0]!.description ?? '' })
    const comparison = compareDocuments(doc, next)
    expect(comparison.roles).toEqual([{ kind: 'changed', before: doc.roles[0], after: next.roles[0] }])
    expect(describeRoleDiff(comparison.roles[0]!)).toBe('Rolle Geschäftsführung: Kürzel GF → CEO')
    expect(comparison.tasks).toEqual([])
  })

  it('reports roles, Themenbereiche and document data', () => {
    let next = addRole(doc, { id: 'QA', name: 'Qualitätssicherung', description: '' })
    next = setAssignment(next, 'RACI-06-001', 'QA', 'A')
    next = deleteRole(next, 'DSB')
    next = updateSection(next, 'S03', { title: 'Texte und Bilder', icon: 'file-text' })
    next = must(addSection(next, { title: 'Nachbereitung' })).doc
    next = updateDocumentMeta(next, { title: doc.title, version: '1.1', status: doc.status })
    const comparison = compareDocuments(doc, next)
    expect(comparison.roles.map((diff) => diff.kind)).toEqual(['added', 'removed'])
    expect(comparison.sections).toMatchObject([
      { kind: 'renamed', before: { title: 'Inhalte' }, after: { title: 'Texte und Bilder' } },
      { kind: 'added', section: { title: 'Nachbereitung', number: '7' } },
    ])
    expect(comparison.document).toEqual([{ field: 'version', before: '1.0', after: '1.1' }])
    expect([
      ...comparison.document.map(describeDocumentChange),
      ...comparison.roles.map(describeRoleDiff),
      ...comparison.sections.map(describeSectionDiff),
    ]).toEqual([
      'Version: „1.0“ → „1.1“',
      'Neue Rolle: Qualitätssicherung (QA)',
      'Rolle entfernt: Datenschutz (DSB)',
      'Themenbereich umbenannt: „Inhalte“ → „Texte und Bilder“',
      'Neuer Themenbereich: „7 Nachbereitung“',
    ])
    // The new role's cell counts; the removed role's cells do not.
    const task = comparison.tasks.find((diff) => diff.task.id === 'RACI-06-001')
    expect(changesOf(task).map((change) => describeTaskChange(change, comparison.roleNames))).toEqual([
      'Qualitätssicherung führt jetzt aus (vorher: nicht beteiligt)',
    ])
    expect(comparison.tasks).toHaveLength(1)
  })
})

describe('describeTaskHolders', () => {
  it('names who is accountable, executes and decides', () => {
    const comparison = compareDocuments(doc, doc)
    expect(describeTaskHolders(doc.sections[0]!.tasks[1]!, comparison.roleNames)).toBe(
      'Verantwortet: Geschäftsführung · Führt aus: Projektleitung · Entscheidet: Geschäftsführung',
    )
    expect(describeTaskHolders({ ...doc.sections[0]!.tasks[0]!, assignments: {} }, comparison.roleNames)).toBe(
      'Verantwortet: niemand · Führt aus: niemand',
    )
  })
})

describe('describeTaskChange', () => {
  const names = { GF: 'Geschäftsführung', MK: 'Marketing' }

  it('says plainly who does what now and before', () => {
    expect(describeTaskChange({ kind: 'assignment', roleId: 'MK', before: 'B', after: '' }, names)).toBe(
      'Marketing ist nicht mehr beteiligt (vorher: berät)',
    )
    expect(describeTaskChange({ kind: 'assignment', roleId: 'GF', before: 'V', after: 'V/A' }, names)).toBe(
      'Geschäftsführung verantwortet und führt jetzt aus (vorher: verantwortet)',
    )
    expect(describeTaskChange({ kind: 'decision', before: 'GF', after: null }, names)).toBe(
      'Entscheidet jetzt: niemand (vorher: Geschäftsführung)',
    )
    expect(describeTaskChange({ kind: 'text', field: 'description', before: 'Alt', after: '' }, names)).toBe(
      'Beschreibung entfernt (vorher: „Alt“)',
    )
  })
})

function must<T>(value: T | undefined): T {
  if (value === undefined) throw new Error('expected a value')
  return value
}
