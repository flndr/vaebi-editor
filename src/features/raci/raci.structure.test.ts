import { describe, expect, it } from 'vitest'
import { SAMPLE } from '@/test/fixtures'
import { createEmptyDocument } from './raci.empty'
import { parseRaciJson, serializeDocument } from './raci.io'
import { addTask, findTask, setDecisionAuthority, updateTask } from './raci.operations'
import {
  addRole,
  addSection,
  countRoleAssignments,
  countTasksWithRemovedStatus,
  deleteRole,
  deleteSection,
  moveRole,
  moveSection,
  nextSectionId,
  placeSection,
  updateDocumentMeta,
  updateRole,
  updateSection,
  updateTaskStatuses,
  validateRoleInput,
  validateStatusRows,
} from './raci.structure'
import type { RaciDocument } from './raci.types'

const doc = SAMPLE
const snapshot = structuredClone(doc)

/** The exported document must import again without errors. */
function expectReimportable(next: RaciDocument) {
  const result = parseRaciJson(serializeDocument(next))
  if (!result.ok) throw new Error(result.errors.join('\n'))
  expect(result.doc).toEqual(next)
}

const task = (d: RaciDocument, id: string) => findTask(d, id)!.task

describe('roles', () => {
  it('validates ID and name', () => {
    expect(validateRoleInput(doc, { id: ' ', name: '' })).toEqual({
      id: 'Bitte ein Kürzel eingeben.',
      name: 'Bitte einen Namen eingeben.',
    })
    expect(validateRoleInput(doc, { id: 'GF', name: 'X' }).id).toBe('Das Kürzel „GF“ ist bereits vergeben.')
    expect(validateRoleInput(doc, { id: 'GF', name: 'X' }, 'GF')).toEqual({})
  })

  it('adds a role with an empty assignment in every task', () => {
    const next = addRole(doc, { id: ' PO ', name: ' Product Owner ', description: '' })
    expect(next.roles.at(-1)).toEqual({ id: 'PO', name: 'Product Owner' })
    expect(next.sections.flatMap((s) => s.tasks).every((t) => t.assignments.PO === '')).toBe(true)
    expect(addRole(doc, { id: 'GF', name: 'Doppelt' })).toBe(doc)
    expectReimportable(next)
  })

  it('renames the assignment key in all tasks when the ID changes, keeping the key order', () => {
    const next = updateRole(doc, 'MK', { id: 'KOM', name: 'Kommunikation', description: 'Neu' })
    expect(next.roles[2]).toEqual({ id: 'KOM', name: 'Kommunikation', description: 'Neu' })
    expect(Object.keys(task(next, 'RACI-01-001').assignments)).toEqual(['GF', 'PL', 'KOM', 'RED', 'UX', 'DEV', 'DSB'])
    expect(task(next, 'RACI-01-001').assignments.KOM).toBe(task(doc, 'RACI-01-001').assignments.MK)
    expectReimportable(next)
  })

  it('removes the description when it is cleared and ignores invalid edits', () => {
    expect(updateRole(doc, 'DSB', { id: 'DSB', name: 'Datenschutz', description: ' ' }).roles[6]).not.toHaveProperty(
      'description',
    )
    expect(updateRole(doc, 'DSB', { id: 'GF', name: 'X' })).toBe(doc)
    expect(updateRole(doc, 'XYZ', { id: 'Q', name: 'X' })).toBe(doc)
  })

  it('moves a role left and right', () => {
    expect(moveRole(doc, 'PL', -1).roles.map((r) => r.id)).toEqual(['PL', 'GF', 'MK', 'RED', 'UX', 'DEV', 'DSB'])
    expect(moveRole(doc, 'UX', 1).roles.map((r) => r.id)).toEqual(['GF', 'PL', 'MK', 'RED', 'DEV', 'UX', 'DSB'])
    expect(moveRole(doc, 'GF', -1)).toBe(doc)
    expect(moveRole(doc, 'DSB', 1)).toBe(doc)
  })

  it('moves the decision authority (E) with a renamed role and removes it with a deleted role', () => {
    const withE = setDecisionAuthority(doc, 'RACI-01-001', 'MK')
    expect(task(updateRole(withE, 'MK', { id: 'KOM', name: 'X' }), 'RACI-01-001').decisionAuthority).toBe('KOM')
    const deleted = deleteRole(withE, 'MK')
    expect(task(deleted, 'RACI-01-001')).not.toHaveProperty('decisionAuthority')
    expectReimportable(deleted)
  })

  it('deletes a role with its assignments', () => {
    expect(countRoleAssignments(doc, 'DEV')).toBeGreaterThan(0)
    const next = deleteRole(doc, 'DEV')
    expect(next.roles.map((r) => r.id)).not.toContain('DEV')
    expect(next.sections.flatMap((s) => s.tasks).some((t) => 'DEV' in t.assignments)).toBe(false)
    expectReimportable(next)
  })
})

describe('Themenbereiche', () => {
  it('continues the section numbering', () => {
    expect(nextSectionId(doc)).toBe('S07')
    expect(nextSectionId(createEmptyDocument())).toBe('S01')
  })

  it('adds a section with icon and gives its tasks matching IDs', () => {
    const added = addSection(doc, { title: ' Neue Themen ', icon: 'rocket' })!
    expect(added.section).toEqual({ id: 'S07', title: 'Neue Themen', icon: 'rocket', tasks: [] })
    const withTask = addTask(added.doc, { sectionId: 'S07', title: 'Erste Aufgabe' })!
    expect(withTask.task.id).toBe('RACI-07-001')
    expect(addSection(doc, { title: '  ' })).toBeUndefined()
    expectReimportable(withTask.doc)
  })

  it('updates title and icon; the default icon is not stored', () => {
    const next = updateSection(doc, 'S02', { title: 'Konzept', icon: 'layers' })
    expect(next.sections[1]).toMatchObject({ id: 'S02', title: 'Konzept', icon: 'layers' })
    expect(updateSection(next, 'S02', { title: 'Konzept', icon: 'folder' }).sections[1]).not.toHaveProperty('icon')
    expect(updateSection(doc, 'S02', { title: '' })).toBe(doc)
  })

  it('moves sections up and down', () => {
    expect(moveSection(doc, 'S02', -1).sections.map((s) => s.id).slice(0, 2)).toEqual(['S02', 'S01'])
    expect(moveSection(doc, 'S06', 1)).toBe(doc)
  })

  it('places a section at a new position', () => {
    expect(placeSection(doc, 'S05', 0).sections.map((s) => s.id)).toEqual(['S05', 'S01', 'S02', 'S03', 'S04', 'S06'])
    expect(placeSection(doc, 'S01', 5).sections.map((s) => s.id).at(-1)).toBe('S01')
    expect(placeSection(doc, 'S03', 2)).toBe(doc)
    expect(placeSection(doc, 'S99', 0)).toBe(doc)
  })

  it('deletes a section and moves its tasks unchanged to another one', () => {
    const next = deleteSection(doc, 'S03', { moveTasksTo: 'S01' })
    expect(next.sections.map((s) => s.id)).not.toContain('S03')
    const s01 = next.sections.find((s) => s.id === 'S01')!
    expect(s01.tasks.map((t) => t.id).slice(-doc.sections[2]!.tasks.length)).toEqual(doc.sections[2]!.tasks.map((t) => t.id))
    expect(task(next, 'RACI-03-001')).toBe(task(doc, 'RACI-03-001'))
    expectReimportable(next)
  })

  it('deletes a section together with its tasks', () => {
    const next = deleteSection(doc, 'S03')
    expect(findTask(next, 'RACI-03-001')).toBeUndefined()
    const total = doc.sections.flatMap((s) => s.tasks).length
    expect(next.sections.flatMap((s) => s.tasks)).toHaveLength(total - doc.sections[2]!.tasks.length)
    expect(deleteSection(doc, 'S03', { moveTasksTo: 'S03' })).toBe(doc)
  })
})

describe('document metadata and task statuses', () => {
  it('updates title, version and status', () => {
    const next = updateDocumentMeta(doc, { title: ' Projekt X ', version: '1.0', status: 'Beschlossen' })
    expect(next).toMatchObject({ title: 'Projekt X', version: '1.0', status: 'Beschlossen' })
    expect(updateDocumentMeta(doc, { title: '', version: '1', status: '' })).toBe(doc)
  })

  it('validates the status list', () => {
    expect(validateStatusRows([], 'x')).toMatch(/Mindestens ein Status/)
    expect(validateStatusRows([{ value: 'A' }, { value: ' ' }], 'A')).toMatch(/nicht leer/)
    expect(validateStatusRows([{ value: 'A' }, { value: 'A' }], 'A')).toMatch(/doppelt/)
    expect(validateStatusRows([{ value: 'A' }], 'B')).toMatch(/Standardstatus/)
    expect(validateStatusRows([{ value: 'A' }], 'A')).toBeUndefined()
  })

  it('renames and removes statuses in all tasks and keeps other workflow fields', () => {
    const marked = updateTask(updateTask(doc, 'RACI-01-001', { status: 'In Diskussion' }), 'RACI-01-002', {
      status: 'In Diskussion',
    })
    const rows = [
      { original: 'Entwurf', value: 'Offen' },
      { original: 'In Diskussion', value: 'In Klärung' },
      { value: 'Erledigt' },
    ]
    // Keeping only the first row removes every status but "Entwurf".
    const notDraft = marked.sections.flatMap((s) => s.tasks).filter((t) => t.status !== 'Entwurf').length
    expect(countTasksWithRemovedStatus(marked, [rows[0]!])).toBe(notDraft)
    const next = updateTaskStatuses(marked, rows, 'Offen')
    expect(next.workflow).toMatchObject({
      recommendedStatuses: ['Offen', 'In Klärung', 'Erledigt'],
      defaultTaskStatus: 'Offen',
      hinweis: doc.workflow?.hinweis,
    })
    expect(task(next, 'RACI-01-001').status).toBe('In Klärung')
    expect(task(next, 'RACI-01-003').status).toBe('Offen')
    expect(addTask(next, { sectionId: 'S01', title: 'Neu' })!.task.status).toBe('Offen')
    expectReimportable(next)
  })

  it('gives tasks with a removed status the default status', () => {
    const next = updateTaskStatuses(doc, [{ value: 'Neu' }], 'Neu')
    expect(next.sections.flatMap((s) => s.tasks).every((t) => t.status === 'Neu')).toBe(true)
  })
})

it('never mutates its input', () => {
  addRole(doc, { id: 'X', name: 'X' })
  updateRole(doc, 'GF', { id: 'L', name: 'L' })
  deleteRole(doc, 'GF')
  addSection(doc, { title: 'X' })
  deleteSection(doc, 'S01', { moveTasksTo: 'S02' })
  updateTaskStatuses(doc, [{ original: 'Entwurf', value: 'Neu' }], 'Neu')
  expect(doc).toEqual(snapshot)
})
