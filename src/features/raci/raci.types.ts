import type { z } from 'zod'
import type {
  raciDocumentSchema,
  raciRoleSchema,
  raciSectionSchema,
  raciTaskSchema,
} from './raci.schema'

/**
 * Values of a cell: V Ergebnisverantwortung, A Ausführung, B Beratung, I Information and V/A
 * (both). Files up to format v1 used A, R, C, I, A/R – see `raci.migrate.ts`. The decision
 * authority (E) is stored separately (`decisionAuthority`).
 */
export const RACI_VALUES = ['V', 'A', 'B', 'I', 'V/A'] as const

export type RaciValue = (typeof RACI_VALUES)[number]

/** A cell is either a value or empty (`""`). A missing role key also counts as empty. */
export type RaciCellValue = RaciValue | ''

export const RACI_LABELS: Record<RaciCellValue, string> = {
  V: 'Ergebnisverantwortung',
  A: 'Ausführung',
  B: 'Beratung',
  I: 'Information',
  'V/A': 'Ergebnisverantwortung und Ausführung',
  '': 'Keine Zuordnung',
}

export type RaciDocument = z.infer<typeof raciDocumentSchema>
export type RaciRole = z.infer<typeof raciRoleSchema>
export type RaciSection = z.infer<typeof raciSectionSchema>
export type RaciTask = z.infer<typeof raciTaskSchema>
