import { describe, expect, it } from 'vitest'
import { SAMPLE } from '@/test/fixtures'
import { parseRaciJson, serializeDocument } from './raci.io'
import { carryNumbering, renumber, sectionNumber, taskNumber } from './raci.numbering'
import { addTask, deleteTask, duplicateTask, findTask, moveTask, placeTask, restoreTask } from './raci.operations'
import { addSection, deleteSection, placeSection } from './raci.structure'
import type { RaciDocument } from './raci.types'

const doc = SAMPLE // S03 has six tasks (3.6 is its highest), S06 is the last of six Themenbereiche

function must<T>(value: T | undefined): T {
  if (value === undefined) throw new Error('expected a value')
  return value
}

const ids = (d: RaciDocument, sectionId: string) => d.sections.find((s) => s.id === sectionId)!.tasks.map((t) => t.id)

describe('numbers shown for tasks and Themenbereiche', () => {
  it('reads them from the IDs, without leading zeros', () => {
    expect(taskNumber('RACI-01-002')).toBe('1.2')
    expect(taskNumber('RACI-12-140')).toBe('12.140')
    expect(sectionNumber('S03', 0)).toBe('3')
  })

  it('shows IDs in another scheme as they are, sections by position', () => {
    expect(taskNumber('T-17')).toBe('T-17')
    expect(sectionNumber('strategy', 4)).toBe('5')
  })
})

describe('numbers are never given out twice', () => {
  it('remembers the number of a deleted task and drops it once an ID shows a higher one', () => {
    const removed = must(deleteTask(doc, 'RACI-03-006')) // the highest in S03
    expect(removed.doc.numbering).toEqual({ lastTask: { '3': 6 } })
    const added = must(addTask(removed.doc, { sectionId: 'S03', title: 'Neu' }))
    expect(added.task.id).toBe('RACI-03-007')
    expect(added.doc).not.toHaveProperty('numbering')
  })

  it('needs no entry when a lower number is deleted, and undo restores the document exactly', () => {
    expect(must(deleteTask(doc, 'RACI-03-001')).doc).not.toHaveProperty('numbering')
    const removed = must(deleteTask(doc, 'RACI-03-006'))
    const restored = restoreTask(removed.doc, removed.removed)
    expect(serializeDocument(restored)).toBe(serializeDocument(doc))
  })

  it('also covers duplicates, moved tasks and deleted Themenbereiche', () => {
    const removed = must(deleteTask(doc, 'RACI-03-006'))
    expect(must(duplicateTask(removed.doc, 'RACI-03-001')).task.id).toBe('RACI-03-007')

    // A task moved out keeps its number; its old section does not reuse it.
    const moved = moveTask(doc, 'RACI-03-006', 'S01')
    expect(must(addTask(moved, { sectionId: 'S03', title: 'Neu' })).task.id).toBe('RACI-03-007')

    // Deleting the last section with its tasks remembers both kinds of numbers.
    const withoutLast = deleteSection(doc, 'S06')
    expect(withoutLast.numbering).toEqual({ lastSection: 6, lastTask: { '6': 6 } })
    const section = must(addSection(withoutLast, { title: 'Neu' }))
    expect(section.section.id).toBe('S07')
    expect(must(addTask(section.doc, { sectionId: 'S07', title: 'Neu' })).task.id).toBe('RACI-07-001')
  })

  it('leaves documents without deletions as they are', () => {
    expect(carryNumbering(doc, doc)).toBe(doc)
    expect(must(addTask(doc, { sectionId: 'S01', title: 'Neu' })).doc).not.toHaveProperty('numbering')
    expect(placeTask(doc, 'RACI-01-003', 'S01', 0)).not.toHaveProperty('numbering')
  })

  it('keeps the remembered numbers through export and import', () => {
    const removed = must(deleteTask(doc, 'RACI-03-006')).doc
    const text = serializeDocument(removed)
    const parsed = parseRaciJson(text)
    if (!parsed.ok) throw new Error(parsed.errors.join('\n'))
    expect(parsed.doc.numbering).toEqual({ lastTask: { '3': 6 } })
    expect(serializeDocument(parsed.doc)).toBe(text)
  })
})

describe('renumber', () => {
  it('changes nothing when the numbers already follow the order', () => {
    const result = renumber(doc)
    expect(result.doc).toBe(doc)
    expect(result.taskIds.size).toBe(0)
  })

  it('numbers Themenbereiche and tasks in the current order and forgets deleted numbers', () => {
    let next = placeTask(doc, 'RACI-01-003', 'S01', 0) // 1.3 first
    next = moveTask(next, 'RACI-02-001', 'S01') // 2.1 at the end of S01
    next = must(deleteTask(next, 'RACI-03-006')).doc
    next = placeSection(next, 'S03', 0) // Themenbereich 3 first

    const result = renumber(next)
    expect(result.doc.sections.map((s) => s.id)).toEqual(['S01', 'S02', 'S03', 'S04', 'S05', 'S06'])
    expect(result.doc.sections[0]!.title).toBe(doc.sections[2]!.title)
    expect(ids(result.doc, 'S01')).toEqual(Array.from({ length: 5 }, (_, i) => `RACI-01-00${i + 1}`))
    expect(ids(result.doc, 'S02').slice(0, 2)).toEqual(['RACI-02-001', 'RACI-02-002'])
    expect(result.doc).not.toHaveProperty('numbering')

    expect(result.sectionIds.get('S03')).toBe('S01')
    expect(result.sectionIds.get('S01')).toBe('S02')
    expect(result.taskIds.get('RACI-01-003')).toBe('RACI-02-001')
    expect(result.taskIds.get('RACI-02-001')).toBe('RACI-02-007')
    expect(result.taskIds.get('RACI-03-001')).toBe('RACI-01-001')
    // The task itself is unchanged apart from its ID.
    const before = findTask(next, 'RACI-01-003')!.task
    expect(findTask(result.doc, 'RACI-02-001')!.task).toEqual({ ...before, id: 'RACI-02-001' })
  })
})
