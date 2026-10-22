import { describe, expect, it } from 'vitest'
import { SAMPLE } from '@/test/fixtures'
import {
  addTask,
  deleteTask,
  duplicateTask,
  findTask,
  moveTask,
  nextTaskId,
  placeTask,
  renameTask,
  setCellState,
  setDecisionAuthority,
  toggleDecisionAuthority,
  restoreTask,
  setAssignment,
  updateTask,
} from './raci.operations'
import { RACI_VALUES } from './raci.types'
import type { RaciDocument } from './raci.types'

const doc = SAMPLE
const snapshot = structuredClone(doc)

function sectionTaskIds(d: RaciDocument, sectionId: string): string[] {
  return d.sections.find((s) => s.id === sectionId)?.tasks.map((t) => t.id) ?? []
}

function must<T>(value: T | undefined): T {
  if (value === undefined) throw new Error('unexpected undefined')
  return value
}

describe('nextTaskId', () => {
  it('continues the numbering of the section', () => {
    expect(nextTaskId(doc, 'S03')).toBe('RACI-03-007')
    expect(nextTaskId(doc, 'S02')).toBe('RACI-02-008')
  })

  it('does not reuse IDs of tasks moved to another section or reserved for undo', () => {
    const moved = moveTask(doc, 'RACI-03-006', 'S01')
    expect(nextTaskId(moved, 'S03')).toBe('RACI-03-007')
    const removed = must(deleteTask(doc, 'RACI-03-006'))
    expect(nextTaskId(removed.doc, 'S03', [removed.removed.task.id])).toBe('RACI-03-007')
  })
})

describe('addTask', () => {
  it('creates a draft task with empty assignments at the end of the section', () => {
    const { doc: next, task } = must(
      addTask(doc, { sectionId: 'S03', title: '  Neue Aufgabe ', outcome: ' Ergebnis ', description: 'Text' }),
    )
    expect(task).toEqual({
      id: 'RACI-03-007',
      title: 'Neue Aufgabe',
      outcome: 'Ergebnis',
      description: 'Text',
      assignments: { GF: '', PL: '', MK: '', RED: '', UX: '', DEV: '', DSB: '' },
      status: 'Entwurf',
      comment: '',
      decisionLog: [],
    })
    expect(sectionTaskIds(next, 'S03').at(-1)).toBe('RACI-03-007')
    expect(next.sections[0]).toBe(doc.sections[0])
  })

  it('omits an empty description and rejects empty titles or unknown sections', () => {
    expect(must(addTask(doc, { sectionId: 'S01', title: 'X', description: ' ' })).task).not.toHaveProperty(
      'description',
    )
    expect(addTask(doc, { sectionId: 'S01', title: '   ' })).toBeUndefined()
    expect(addTask(doc, { sectionId: 'S99', title: 'X' })).toBeUndefined()
  })
})

describe('updateTask / renameTask', () => {
  it('renames with trimming and rejects empty titles', () => {
    const renamed = renameTask(doc, 'RACI-01-001', '  Neuer Titel  ')
    expect(findTask(renamed, 'RACI-01-001')?.task.title).toBe('Neuer Titel')
    expect(renameTask(doc, 'RACI-01-001', '   ')).toBe(doc)
  })

  it('updates description and status; an empty description removes the field', () => {
    const withDescription = updateTask(doc, 'RACI-01-001', { description: 'Details', status: 'Abgestimmt' })
    const task = findTask(withDescription, 'RACI-01-001')?.task
    expect(task?.description).toBe('Details')
    expect(task?.status).toBe('Abgestimmt')
    const cleared = updateTask(withDescription, 'RACI-01-001', { description: '' })
    expect(findTask(cleared, 'RACI-01-001')?.task).not.toHaveProperty('description')
  })

  it('sets and removes the outcome without leaving an empty field behind', () => {
    const withOutcome = updateTask(doc, 'RACI-01-001', { outcome: 'Ziele liegen vor\nabgestimmt' })
    expect(findTask(withOutcome, 'RACI-01-001')?.task.outcome).toBe('Ziele liegen vor\nabgestimmt')
    const cleared = updateTask(withOutcome, 'RACI-01-001', { outcome: '' })
    expect(findTask(cleared, 'RACI-01-001')?.task).not.toHaveProperty('outcome')
    expect(updateTask(doc, 'RACI-01-001', { outcome: '' })).toBe(doc)
  })

  it('returns the same document when nothing changes', () => {
    expect(updateTask(doc, 'RACI-01-001', { status: 'Entwurf' })).toBe(doc)
    expect(updateTask(doc, 'unknown', { title: 'X' })).toBe(doc)
  })
})

describe('setAssignment', () => {
  it('sets every value and clears a cell', () => {
    let next = doc
    for (const value of RACI_VALUES) {
      next = setAssignment(next, 'RACI-01-001', 'RED', value)
      expect(findTask(next, 'RACI-01-001')?.task.assignments.RED).toBe(value)
    }
    next = setAssignment(next, 'RACI-01-001', 'RED', '')
    expect(findTask(next, 'RACI-01-001')?.task.assignments.RED).toBe('')
  })

  it('keeps the role order of the assignments and ignores unknown roles', () => {
    const next = setAssignment(doc, 'RACI-01-001', 'UX', 'A')
    expect(Object.keys(must(findTask(next, 'RACI-01-001')).task.assignments)).toEqual(
      Object.keys(must(findTask(doc, 'RACI-01-001')).task.assignments),
    )
    expect(setAssignment(doc, 'RACI-01-001', 'XYZ', 'A')).toBe(doc)
  })
})

describe('decision authority (E)', () => {
  const holder = (d: RaciDocument, id = 'RACI-01-001') => findTask(d, id)?.task.decisionAuthority ?? null

  it('gives one role E; giving it to another role takes it from the previous one', () => {
    const first = setDecisionAuthority(doc, 'RACI-01-001', 'PL')
    expect(holder(first)).toBe('PL')
    const second = setDecisionAuthority(first, 'RACI-01-001', 'DSB')
    expect(holder(second)).toBe('DSB')
  })

  it('toggles E and removes the field when nobody has it', () => {
    const on = toggleDecisionAuthority(doc, 'RACI-01-001', 'RED')
    expect(holder(on)).toBe('RED')
    const off = toggleDecisionAuthority(on, 'RACI-01-001', 'RED')
    expect(findTask(off, 'RACI-01-001')?.task).not.toHaveProperty('decisionAuthority')
    expect(setDecisionAuthority(doc, 'RACI-01-001', null)).toBe(doc)
  })

  it('is independent of the values, also for an empty assignment', () => {
    const empty = setAssignment(doc, 'RACI-01-001', 'DEV', '')
    const withE = setDecisionAuthority(empty, 'RACI-01-001', 'DEV')
    expect(findTask(withE, 'RACI-01-001')?.task.assignments).toEqual(findTask(empty, 'RACI-01-001')?.task.assignments)
    expect(holder(setAssignment(withE, 'RACI-01-001', 'DEV', 'A'))).toBe('DEV')
  })

  it('ignores unknown roles and copies E when duplicating', () => {
    expect(setDecisionAuthority(doc, 'RACI-01-001', 'CEO')).toBe(doc)
    const withE = setDecisionAuthority(doc, 'RACI-01-001', 'UX')
    expect(must(duplicateTask(withE, 'RACI-01-001')).task.decisionAuthority).toBe('UX')
  })
})

describe('setCellState (cell menu)', () => {
  const task = (d: RaciDocument) => must(findTask(d, 'RACI-01-001')).task

  it('sets value and E in one step, taking E from the previous role', () => {
    const before = setDecisionAuthority(doc, 'RACI-01-001', 'DSB')
    const next = setCellState(before, 'RACI-01-001', 'GF', 'V', true)
    expect(task(next).assignments.GF).toBe('V')
    expect(task(next).decisionAuthority).toBe('GF')
    const combined = setCellState(next, 'RACI-01-001', 'PL', 'V/A', true)
    expect(task(combined)).toMatchObject({ decisionAuthority: 'PL', assignments: { PL: 'V/A' } })
  })

  it('a value without E removes E only from this role', () => {
    const withE = setDecisionAuthority(doc, 'RACI-01-001', 'GF')
    const other = setCellState(withE, 'RACI-01-001', 'PL', 'A', false)
    expect(task(other).decisionAuthority).toBe('GF')
    const plain = setCellState(withE, 'RACI-01-001', 'GF', 'V', false)
    expect(task(plain)).not.toHaveProperty('decisionAuthority')
    expect(task(plain).assignments.GF).toBe('V')
  })

  it('changes nothing if the state is already set', () => {
    expect(setCellState(doc, 'RACI-01-001', 'GF', 'V', false)).toBe(doc)
  })
})

describe('moveTask', () => {
  it('moves the unchanged task object to the end of the target section', () => {
    const original = must(findTask(doc, 'RACI-01-002')).task
    const next = moveTask(doc, 'RACI-01-002', 'S04')
    expect(sectionTaskIds(next, 'S01')).not.toContain('RACI-01-002')
    expect(sectionTaskIds(next, 'S04').at(-1)).toBe('RACI-01-002')
    expect(findTask(next, 'RACI-01-002')?.task).toBe(original)
  })

  it('is a no-op for the same or an unknown section', () => {
    expect(moveTask(doc, 'RACI-01-002', 'S01')).toBe(doc)
    expect(moveTask(doc, 'RACI-01-002', 'S99')).toBe(doc)
  })
})

describe('placeTask', () => {
  it('reorders a task within its section', () => {
    const next = placeTask(doc, 'RACI-01-001', 'S01', 2)
    expect(sectionTaskIds(next, 'S01').slice(0, 3)).toEqual(['RACI-01-002', 'RACI-01-003', 'RACI-01-001'])
    expect(findTask(next, 'RACI-01-001')?.task).toBe(findTask(doc, 'RACI-01-001')?.task)
  })

  it('places a task at a position in another section', () => {
    const next = placeTask(doc, 'RACI-01-001', 'S02', 1)
    expect(sectionTaskIds(next, 'S01')).not.toContain('RACI-01-001')
    expect(sectionTaskIds(next, 'S02').slice(0, 3)).toEqual(['RACI-02-001', 'RACI-01-001', 'RACI-02-002'])
    expect(sectionTaskIds(placeTask(doc, 'RACI-01-001', 'S02', 999), 'S02').at(-1)).toBe('RACI-01-001')
  })

  it('is a no-op for the same position or unknown targets', () => {
    expect(placeTask(doc, 'RACI-01-003', 'S01', 2)).toBe(doc)
    expect(placeTask(doc, 'RACI-01-003', 'S99', 0)).toBe(doc)
    expect(placeTask(doc, 'unknown', 'S01', 0)).toBe(doc)
  })
})

describe('duplicateTask', () => {
  it('copies title, description and assignments into a new draft after the original', () => {
    const source = updateTask(doc, 'RACI-02-004', { description: 'Beschreibung', status: 'Beschlossen', outcome: 'Ergebnis' })
    const original = must(findTask(source, 'RACI-02-004')).task
    const { doc: next, task } = must(duplicateTask(source, 'RACI-02-004'))
    expect(task).toEqual({
      id: 'RACI-02-008',
      title: original.title,
      outcome: 'Ergebnis',
      description: 'Beschreibung',
      assignments: original.assignments,
      status: 'Entwurf',
      comment: '',
      decisionLog: [],
    })
    expect(task.assignments).not.toBe(original.assignments)
    const ids = sectionTaskIds(next, 'S02')
    expect(ids[ids.indexOf('RACI-02-004') + 1]).toBe('RACI-02-008')
  })
})

describe('deleteTask / restoreTask', () => {
  it('removes a task and restores it at its former position', () => {
    const { doc: next, removed } = must(deleteTask(doc, 'RACI-05-003'))
    expect(findTask(next, 'RACI-05-003')).toBeUndefined()
    expect(removed).toMatchObject({ sectionId: 'S05', index: 2 })
    const restored = restoreTask(next, removed)
    expect(sectionTaskIds(restored, 'S05')).toEqual(sectionTaskIds(doc, 'S05'))
  })

  it('does not restore a task whose ID exists again', () => {
    const { doc: next, removed } = must(deleteTask(doc, 'RACI-05-003'))
    const again = restoreTask(next, removed)
    expect(restoreTask(again, removed)).toBe(again)
  })
})

it('never mutates its input', () => {
  addTask(doc, { sectionId: 'S01', title: 'X' })
  renameTask(doc, 'RACI-01-001', 'Y')
  setAssignment(doc, 'RACI-01-001', 'GF', '')
  moveTask(doc, 'RACI-01-001', 'S02')
  duplicateTask(doc, 'RACI-01-001')
  deleteTask(doc, 'RACI-01-001')
  expect(doc).toEqual(snapshot)
})
