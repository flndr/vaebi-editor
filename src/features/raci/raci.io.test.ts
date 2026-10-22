import { describe, expect, it } from 'vitest'
import { SAMPLE_TEXT as initialText, SAMPLE_V1_TEXT } from '@/test/fixtures'
import { createEmptyDocument } from './raci.empty'
import { exportFileName, parseRaciJson, serializeDocument, slugify } from './raci.io'
import { setAssignment } from './raci.operations'
import type { RaciDocument } from './raci.types'

function parseOk(text: string): RaciDocument {
  const result = parseRaciJson(text)
  if (!result.ok) throw new Error(result.errors.join('\n'))
  return result.doc
}

function mutated(update: (data: any) => void): string {
  const data = JSON.parse(initialText)
  update(data)
  return JSON.stringify(data)
}

function parseErrors(text: string): string[] {
  const result = parseRaciJson(text)
  expect(result.ok).toBe(false)
  return result.ok ? [] : result.errors
}

describe('initial data', () => {
  it('loads the complete sample file', () => {
    const doc = parseOk(initialText)
    expect(doc.sections).toHaveLength(6)
    expect(doc.roles.map((role) => role.id)).toEqual(['GF', 'PL', 'MK', 'RED', 'UX', 'DEV', 'DSB'])
    const ids = doc.sections.flatMap((section) => section.tasks.map((task) => task.id))
    expect(ids).toHaveLength(37)
    expect(new Set(ids).size).toBe(37)
  })

})

describe('export', () => {
  it('reproduces the unchanged sample file byte for byte, including all metadata', () => {
    expect(serializeDocument(parseOk(initialText))).toBe(initialText)
  })

  it('round-trips an edited document without losing data', () => {
    const edited = setAssignment(parseOk(initialText), 'RACI-02-003', 'MK', '')
    const exported = serializeDocument(edited)
    const reimported = parseOk(exported)
    expect(reimported).toEqual(edited)
    expect(serializeDocument(reimported)).toBe(exported)
    for (const key of ['projekt', 'workflow']) {
      expect(reimported[key]).toBeDefined()
      expect(reimported[key]).toEqual(JSON.parse(initialText)[key])
    }
  })

  it('keeps unknown fields on all levels', () => {
    const text = mutated((data) => {
      data.extra = { nested: true }
      data.roles[0].color = 'red'
      data.sections[0].note = 'x'
      data.sections[0].tasks[0].custom = [1, 2]
    })
    expect(JSON.parse(serializeDocument(parseOk(text)))).toEqual(JSON.parse(text))
  })

  it('accepts empty cells and missing role keys', () => {
    const text = mutated((data) => {
      data.sections[0].tasks[0].assignments.GF = ''
      delete data.sections[0].tasks[0].assignments.DSB
    })
    expect(parseRaciJson(text).ok).toBe(true)
  })

  it('builds a dated file name from the document title', () => {
    expect(exportFileName('Neue RACI-Matrix', new Date(2026, 9, 20))).toBe('neue-raci-matrix-2026-10-20.json')
    expect(exportFileName('Website-Relaunch Musterfirma: Planung und Umsetzung', new Date(2027, 0, 5))).toBe(
      'website-relaunch-musterfirma-planung-und-umsetzung-2027-01-05.json',
    )
    expect(exportFileName('  ', new Date(2026, 9, 20))).toBe('verantwortungsmatrix-2026-10-20.json')
  })

  it('slugifies German titles', () => {
    expect(slugify('Größe & Übersicht – Café')).toBe('groesse-uebersicht-cafe')
    expect(slugify('x'.repeat(80))).toHaveLength(60)
  })

  it('exports and re-imports an empty matrix', () => {
    const empty = createEmptyDocument()
    const exported = serializeDocument(empty)
    expect(parseOk(exported)).toEqual(empty)
    expect(JSON.parse(exported)).toMatchObject({
      schema: 'raci-matrix/v2',
      title: 'Neue Verantwortungsmatrix',
      roles: [],
      sections: [],
    })
  })

  it('converts files with the earlier format identifier and accepts an optional section icon', () => {
    const result = parseRaciJson(SAMPLE_V1_TEXT)
    expect(result.ok && result.migrated && result.doc.schema).toBe('raci-matrix/v2')
    expect(parseRaciJson(initialText)).toMatchObject({ ok: true, migrated: false })
    expect(parseRaciJson(mutated((data) => (data.sections[0].icon = 'rocket'))).ok).toBe(true)
    expect(parseErrors(mutated((data) => (data.sections[0].icon = 3)))[0]).toMatch(/Themenbereich S01 › „icon“/)
  })
})

describe('import validation', () => {
  it('rejects empty files and invalid JSON', () => {
    expect(parseErrors('  ')).toEqual(['Die Datei ist leer.'])
    expect(parseErrors('{ "schema": ')[0]).toMatch(/kein gültiges JSON/)
  })

  it('rejects an unknown format', () => {
    expect(parseErrors(mutated((data) => (data.schema = 'other/v2')))[0]).toMatch(/Unbekanntes Format/)
    expect(parseErrors('[]')).not.toHaveLength(0)
  })

  it('reports missing required fields with a readable location', () => {
    const errors = parseErrors(mutated((data) => delete data.sections[2].tasks[4].title))
    expect(errors).toEqual(['Themenbereich S03 › Aufgabe RACI-03-005 › „title“: Pflichtfeld fehlt'])
    expect(parseErrors(mutated((data) => delete data.roles))[0]).toBe('„roles“: Pflichtfeld fehlt')
  })

  it('rejects empty task titles', () => {
    const errors = parseErrors(mutated((data) => (data.sections[0].tasks[0].title = '  ')))
    expect(errors[0]).toMatch(/Aufgabenbezeichnung darf nicht leer sein/)
  })

  it('rejects invalid values', () => {
    const errors = parseErrors(mutated((data) => (data.sections[2].tasks[4].assignments.RED = 'X')))
    // In format v2 the earlier letters R and C are invalid.
    expect(parseErrors(mutated((data) => (data.sections[0].tasks[0].assignments.GF = 'R')))[0]).toMatch(/Ungültiger Wert "R"/)
    expect(errors).toEqual([
      'Themenbereich S03 › Aufgabe RACI-03-005 › Rolle RED: Ungültiger Wert "X" (erlaubt: V, A, B, I, V/A oder leer)',
    ])
  })

  it('accepts an outcome text and rejects other types', () => {
    expect(parseRaciJson(mutated((data) => (data.sections[0].tasks[0].outcome = 'Zeile 1\nZeile 2'))).ok).toBe(true)
    expect(parseErrors(mutated((data) => (data.sections[0].tasks[0].outcome = 42)))[0]).toMatch(
      /^Themenbereich S01 › Aufgabe RACI-01-001 › „outcome“:/,
    )
  })

  it('reads the decision authority (E): a role, null or missing; unknown roles are rejected', () => {
    expect(parseRaciJson(mutated((data) => (data.sections[0].tasks[0].decisionAuthority = 'GF'))).ok).toBe(true)
    expect(parseRaciJson(mutated((data) => (data.sections[0].tasks[0].decisionAuthority = null))).ok).toBe(true)
    // The anchor task has no decisionAuthority at all, others have one.
    expect(parseRaciJson(mutated((data) => delete data.sections[0].tasks[1].decisionAuthority)).ok).toBe(true)
    expect(parseErrors(mutated((data) => (data.sections[2].tasks[4].decisionAuthority = 'CEO')))).toEqual([
      'Themenbereich S03 › Aufgabe RACI-03-005 › „decisionAuthority“: Unbekannte Rolle „CEO“ als Entscheidungsbefugnis (nicht in „roles“ definiert)',
    ])
    expect(parseErrors(mutated((data) => (data.sections[0].tasks[0].decisionAuthority = ['GF', 'PL'])))[0]).toMatch(
      /Aufgabe RACI-01-001 › „decisionAuthority“/,
    )
  })

  it('rejects duplicate task IDs across sections', () => {
    const errors = parseErrors(mutated((data) => (data.sections[5].tasks[0].id = 'RACI-01-001')))
    expect(errors).toEqual([
      'Themenbereich S06 › Aufgabe RACI-01-001 › „id“: Aufgaben-ID „RACI-01-001“ ist mehrfach vorhanden',
    ])
  })

  it('rejects assignments to unknown roles', () => {
    const errors = parseErrors(mutated((data) => (data.sections[0].tasks[1].assignments.XYZ = 'B')))
    expect(errors[0]).toMatch(/Aufgabe RACI-01-002 › Rolle XYZ: Unbekannte Rolle „XYZ“/)
  })

  it('rejects duplicate role and section IDs', () => {
    expect(parseErrors(mutated((data) => (data.roles[1].id = 'GF')))[0]).toMatch(/Rollen-ID „GF“ ist mehrfach/)
    expect(parseErrors(mutated((data) => (data.sections[1].id = 'S01')))[0]).toMatch(
      /Themenbereichs-ID „S01“ ist mehrfach/,
    )
  })
})
