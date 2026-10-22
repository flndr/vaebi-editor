import sampleText from '../../beispiele/website-relaunch.json?raw'
import { parseRaciJson } from '@/features/raci/raci.io'
import type { RaciDocument } from '@/features/raci/raci.types'

/**
 * The fictional sample `beispiele/website-relaunch.json` (format v2): 7 roles, 6 Themenbereiche,
 * 37 complete tasks with mixed statuses, some decisions (E), Ergebnisse, an unknown top-level
 * field (`projekt`) and one in `workflow`. Its unchanged export is byte-identical to this text.
 */
export const SAMPLE_TEXT: string = sampleText

function parseFixture(text: string): RaciDocument {
  const result = parseRaciJson(text)
  if (!result.ok) throw new Error(`Invalid fixture:\n${result.errors.join('\n')}`)
  return result.doc
}

export const SAMPLE: RaciDocument = parseFixture(SAMPLE_TEXT)

/**
 * Title of the anchor task RACI-01-001, deliberately plain: status "Entwurf", no Ergebnis, no
 * description, no E; GF = V, PL = A (the only A), MK = B, RED = I, UX = I, DEV = I, DSB = B.
 */
export const ANCHOR_TASK = 'Projektziele und Erfolgskriterien festlegen'

const V1_VALUES: Record<string, string> = { V: 'A', A: 'R', B: 'C', I: 'I', 'V/A': 'A/R', '': '' }

/** Letters of format v1 as an older file may describe them in `raciLegend`. */
export const V1_LEGEND = {
  A: { en: 'Accountable', de: 'Rechenschaftspflichtig' },
  R: { en: 'Responsible', de: 'Durchführungsverantwortlich' },
  C: { en: 'Consulted', de: 'Konsultiert' },
  I: { en: 'Informed', de: 'Informiert' },
  'A/R': { de: 'Rechenschaftspflichtig und durchführend' },
}

/**
 * The sample in the earlier format v1 (`raci-matrix/v1`, letters A, R, C, I) – realistic input
 * for the conversion. Without `legend`, converting it gives back exactly `SAMPLE_TEXT`.
 */
export function sampleV1Text({ legend = false } = {}): string {
  const doc = JSON.parse(SAMPLE_TEXT) as Record<string, unknown> & {
    sections: { tasks: { assignments: Record<string, string> }[] }[]
  }
  for (const section of doc.sections) {
    for (const task of section.tasks) {
      task.assignments = Object.fromEntries(
        Object.entries(task.assignments).map(([role, value]) => [role, V1_VALUES[value] ?? value]),
      )
    }
  }
  const v1: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(doc)) {
    v1[key] = key === 'schema' ? 'raci-matrix/v1' : value
    if (key === 'status' && legend) v1.raciLegend = V1_LEGEND
  }
  return `${JSON.stringify(v1, null, 2)}\n`
}

export const SAMPLE_V1_TEXT: string = sampleV1Text()
