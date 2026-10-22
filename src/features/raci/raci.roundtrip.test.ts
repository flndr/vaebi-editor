import { describe, expect, it } from 'vitest'
import { SAMPLE, SAMPLE_TEXT } from '@/test/fixtures'
import { createEmptyDocument } from './raci.empty'
import { parseRaciJson, serializeDocument } from './raci.io'
import * as ops from './raci.operations'
import * as structure from './raci.structure'
import type { RaciDocument } from './raci.types'

/** Export → import → export: nothing may get lost or change. */
function roundTrip(doc: RaciDocument): RaciDocument {
  const exported = serializeDocument(doc)
  const result = parseRaciJson(exported)
  if (!result.ok) throw new Error(result.errors.join('\n'))
  expect(result.doc).toEqual(doc)
  expect(serializeDocument(result.doc)).toBe(exported)
  return result.doc
}

const must = <T>(value: T | undefined): T => {
  if (value === undefined) throw new Error('unexpected undefined')
  return value
}

describe('export and import keep everything', () => {
  it('for a matrix built with every editing feature', () => {
    let doc = createEmptyDocument()
    doc = structure.updateDocumentMeta(doc, { title: 'Projekt Ä/Ö – Test', version: '2.1', status: 'In Abstimmung' })
    doc = structure.updateTaskStatuses(
      doc,
      [{ original: 'Entwurf', value: 'Offen' }, { original: 'In Diskussion', value: 'In Diskussion' }, { value: 'Erledigt' }],
      'Offen',
    )
    doc = structure.addRole(doc, { id: 'PO', name: 'Product Owner', description: 'Verantwortet das Produkt' })
    doc = structure.addRole(doc, { id: 'DEV', name: 'Entwicklung' })
    doc = structure.addRole(doc, { id: 'SM', name: 'Scrum Master' })
    doc = structure.updateRole(doc, 'DEV', { id: 'TEAM', name: 'Entwicklungsteam' })
    doc = structure.moveRole(doc, 'SM', -1)
    const planning = must(structure.addSection(doc, { title: 'Planung', icon: 'target' }))
    doc = planning.doc
    const build = must(structure.addSection(doc, { title: 'Umsetzung', icon: 'wrench' }))
    doc = build.doc
    doc = must(structure.addSection(doc, { title: 'Leer bleibt leer' })).doc
    doc = structure.placeSection(doc, build.section.id, 0)

    const a = must(ops.addTask(doc, { sectionId: 'S01', title: 'Roadmap', outcome: 'Zeile 1\nZeile 2', description: 'Mit „Anführungszeichen“ und \\ Backslash' }))
    doc = a.doc
    const b = must(ops.addTask(doc, { sectionId: 'S01', title: 'Sprint planen' }))
    doc = b.doc
    const c = must(ops.addTask(doc, { sectionId: 'S02', title: 'Feature' }))
    doc = c.doc
    doc = ops.setAssignment(doc, a.task.id, 'PO', 'V/A')
    doc = ops.setAssignment(doc, a.task.id, 'TEAM', 'B')
    doc = ops.setAssignment(doc, b.task.id, 'SM', 'A')
    doc = ops.setAssignment(doc, b.task.id, 'SM', '') // cleared again
    doc = ops.updateTask(doc, b.task.id, { status: 'In Diskussion', outcome: 'Sprint-Backlog steht' })
    doc = ops.setDecisionAuthority(doc, a.task.id, 'TEAM') // E on a B cell
    doc = ops.setDecisionAuthority(doc, b.task.id, 'SM') // E on an empty cell
    doc = ops.setCellState(doc, c.task.id, 'PO', 'V', true) // "V E" from the cell menu
    doc = ops.placeTask(doc, b.task.id, 'S01', 0)
    doc = ops.placeTask(doc, c.task.id, 'S01', 1) // moved into another section, keeps its ID
    doc = must(ops.duplicateTask(doc, a.task.id)).doc
    doc = must(ops.deleteTask(doc, must(ops.findTask(doc, 'RACI-01-003')).task.id)).doc

    const imported = roundTrip(doc)
    expect(imported.schema).toBe('raci-matrix/v2')
    expect(imported.roles.map((r) => r.id)).toEqual(['PO', 'SM', 'TEAM'])
    expect(imported.sections.map((s) => [s.id, s.icon ?? null, s.tasks.length])).toEqual([
      ['S02', 'wrench', 0],
      ['S01', 'target', 3],
      ['S03', null, 0],
    ])
    expect(must(ops.findTask(imported, b.task.id)).task.decisionAuthority).toBe('SM')
    expect(must(ops.findTask(imported, a.task.id)).task).toMatchObject({
      decisionAuthority: 'TEAM',
      outcome: 'Zeile 1\nZeile 2',
      assignments: { PO: 'V/A', TEAM: 'B', SM: '' },
      status: 'Offen',
    })
    expect(must(ops.findTask(imported, c.task.id)).task).toMatchObject({ decisionAuthority: 'PO', assignments: { PO: 'V' } })
    expect(imported.workflow).toEqual({ recommendedStatuses: ['Offen', 'In Diskussion', 'Erledigt'], defaultTaskStatus: 'Offen' })
  })

  it('for the sample file after editing (metadata and unknown fields included)', () => {
    let doc = SAMPLE
    doc = ops.updateTask(doc, 'RACI-01-001', { outcome: 'Ziele sind schriftlich vereinbart', status: 'In Diskussion' })
    doc = structure.updateSection(doc, 'S02', { title: 'Konzept', icon: 'layers' })
    doc = structure.deleteSection(doc, 'S06', { moveTasksTo: 'S05' })
    doc = structure.deleteRole(doc, 'UX')
    const imported = roundTrip(doc)
    for (const key of ['projekt', 'workflow']) {
      expect(imported[key]).toBeDefined()
      expect(imported[key]).toEqual(SAMPLE[key])
    }
    expect(imported.schema).toBe('raci-matrix/v2')
  })

  it('for unchanged files, an empty matrix and data of removed features', () => {
    expect(serializeDocument(must(parseOk(SAMPLE_TEXT)))).toBe(SAMPLE_TEXT)
    roundTrip(createEmptyDocument())
    // "unsure" (removed feature) and other unknown fields stay in the file untouched.
    const legacy = JSON.parse(SAMPLE_TEXT)
    legacy.sections[0].tasks[0].unsure = true
    legacy.sections[0].tasks[0].customField = { nested: [1, 'zwei'] }
    legacy.roles[0].color = '#ff0000'
    const text = `${JSON.stringify(legacy, null, 2)}\n`
    expect(serializeDocument(must(parseOk(text)))).toBe(text)
  })

  it('accepts files with a byte order mark (saved by some Windows tools)', () => {
    expect(parseRaciJson(`\uFEFF${SAMPLE_TEXT}`).ok).toBe(true)
  })
})

function parseOk(text: string): RaciDocument | undefined {
  const result = parseRaciJson(text)
  return result.ok ? result.doc : undefined
}
