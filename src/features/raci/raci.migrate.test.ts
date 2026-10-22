import { describe, expect, it } from 'vitest'
import { SAMPLE, SAMPLE_TEXT, SAMPLE_V1_TEXT, sampleV1Text } from '@/test/fixtures'
import { parseRaciJson, serializeDocument } from './raci.io'
import { migrateToV2 } from './raci.migrate'

const v1 = () => JSON.parse(SAMPLE_V1_TEXT)
const migrate = (data: unknown) => migrateToV2(data).data as any

function countValues(doc: { sections: { tasks: { assignments: Record<string, string> }[] }[] }) {
  const counts: Record<string, number> = {}
  for (const task of doc.sections.flatMap((section) => section.tasks)) {
    for (const value of Object.values(task.assignments)) counts[value] = (counts[value] ?? 0) + 1
  }
  return counts
}

describe('conversion of the earlier letters (A, R, C, I) to V, A, B, I', () => {
  it('converts every task value of a v1 file', () => {
    const now = countValues(SAMPLE)
    expect(countValues(v1())).toEqual({ A: now.V, R: now.A, C: now.B, I: now.I, 'A/R': now['V/A'], '': now[''] })
    expect(countValues(migrate(v1()))).toEqual(now)
    // The anchor task RACI-01-001 had GF = A (accountable) and PL = R (responsible).
    expect(v1().sections[0].tasks[0].assignments).toMatchObject({ GF: 'A', PL: 'R', MK: 'C' })
    expect(SAMPLE.sections[0]!.tasks[0]!.assignments).toMatchObject({ GF: 'V', PL: 'A', MK: 'B' })
  })

  it('converts all old values, keeps E and leaves unknown values for validation', () => {
    const data = v1()
    data.sections[1].tasks[0].assignments = { GF: 'A/R', PL: 'R', DSB: 'C', RED: 'I', UX: '' }
    data.sections[1].tasks[0].decisionAuthority = 'DSB'
    data.sections[0].tasks[0].assignments.RED = 'X'
    const converted = migrate(data)
    expect(converted.sections[1].tasks[0].assignments).toEqual({ GF: 'V/A', PL: 'A', DSB: 'B', RED: 'I', UX: '' })
    expect(converted.sections[1].tasks[0].decisionAuthority).toBe('DSB')
    expect(converted.sections[0].tasks[0].assignments.RED).toBe('X')
    expect(parseRaciJson(JSON.stringify(converted)).ok).toBe(false) // "X" is reported
  })

  it('sets format v2, rewrites raciLegend and keeps everything else in place', () => {
    const original = JSON.parse(sampleV1Text({ legend: true }))
    const converted = migrate(original)
    expect(converted.schema).toBe('raci-matrix/v2')
    expect(Object.keys(converted)).toEqual(Object.keys(original))
    expect(Object.keys(converted.sections[0].tasks[0])).toEqual(Object.keys(original.sections[0].tasks[0]))
    expect(Object.keys(converted.sections[0].tasks[0].assignments)).toEqual(Object.keys(original.sections[0].tasks[0].assignments))
    for (const key of ['projekt', 'workflow', 'roles']) {
      expect(converted[key]).toEqual(original[key])
    }
    expect(converted.raciLegend).toEqual({
      V: { en: 'Accountable', de: 'Ergebnisverantwortung' },
      A: { en: 'Responsible', de: 'Ausführung' },
      E: { de: 'Entscheidungsbefugnis' },
      B: { en: 'Consulted', de: 'Beratung' },
      I: { en: 'Informed', de: 'Information' },
      'V/A': { de: 'Ergebnisverantwortung und Ausführung' },
    })
    // The input object is not changed.
    expect(original.sections[0].tasks[0].assignments.GF).toBe('A')
  })

  it('leaves data in format v2 and unknown formats untouched', () => {
    const current = JSON.parse(SAMPLE_TEXT)
    expect(migrateToV2(current)).toEqual({ data: current, migrated: false })
    expect(migrateToV2(current).data).toBe(current)
    const other = { schema: 'other/v1', sections: [] }
    expect(migrateToV2(other).data).toBe(other)
    expect(migrateToV2(null)).toEqual({ data: null, migrated: false })
    expect(migrateToV2([1])).toEqual({ data: [1], migrated: false })
  })

  it('converts once: the export is v2 and round-trips byte for byte', () => {
    const result = parseRaciJson(SAMPLE_V1_TEXT)
    expect(result.ok && result.migrated).toBe(true)
    const exported = serializeDocument(result.ok ? result.doc : SAMPLE)
    expect(exported).toBe(SAMPLE_TEXT)
    const again = parseRaciJson(exported)
    expect(again.ok && !again.migrated && serializeDocument(again.doc)).toBe(exported)
  })
})
