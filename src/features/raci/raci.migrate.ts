import { SCHEMA_ID } from './raci.schema'
import { RACI_LABELS } from './raci.types'

// Files up to format v1 use the international letters A (accountable), R (responsible),
// C (consulted) and I. Since v2 the German letters V (Ergebnisverantwortung), A (Ausführung),
// B (Beratung) and I are stored. "A" exists in both with a different meaning, so only the format
// identifier tells old from new data – never the values themselves.

/** Format identifiers of files with the earlier letters. */
export const OLD_SCHEMA_IDS: readonly string[] = ['raci-matrix/v1']

/** Shown to the user when a file or the stored data is converted. */
export const LETTER_CHANGES = 'A → V, R → A, C → B'

const TASK_VALUES: Record<string, string> = { A: 'V', R: 'A', C: 'B', I: 'I', 'A/R': 'V/A', '': '' }

/** Old legend keys, in the order of the new legend (E describes `decisionAuthority`). */
const LEGEND: [newKey: string, oldKey: string | null, label: string][] = [
  ['V', 'A', RACI_LABELS.V],
  ['A', 'R', RACI_LABELS.A],
  ['E', null, 'Entscheidungsbefugnis'],
  ['B', 'C', RACI_LABELS.B],
  ['I', 'I', RACI_LABELS.I],
  ['V/A', 'A/R', RACI_LABELS['V/A']],
]

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** New values of an `assignments` object (key order kept; unknown values stay for validation). */
function convertAssignments(assignments: unknown): unknown {
  if (!isRecord(assignments)) return assignments
  return Object.fromEntries(
    Object.entries(assignments).map(([role, value]) => [
      role,
      typeof value === 'string' && Object.hasOwn(TASK_VALUES, value) ? TASK_VALUES[value] : value,
    ]),
  )
}

/** Replaces `assignments` in place of the old one, so the key order of the task is kept. */
function convertTask(task: unknown): unknown {
  if (!isRecord(task) || !('assignments' in task)) return task
  return { ...task, assignments: convertAssignments(task.assignments) }
}

function convertSection(section: unknown): unknown {
  if (!isRecord(section) || !Array.isArray(section.tasks)) return section
  return { ...section, tasks: section.tasks.map(convertTask) }
}

/** A `raciLegend` (a description of the letters inside the file) follows them. */
function convertLegend(legend: Record<string, unknown>): Record<string, unknown> {
  const oldKeys = new Set(LEGEND.map(([, oldKey]) => oldKey))
  const next: Record<string, unknown> = {}
  for (const [newKey, oldKey, label] of LEGEND) {
    const old = oldKey !== null && isRecord(legend[oldKey]) ? legend[oldKey] : {}
    next[newKey] = { ...old, de: label }
  }
  for (const [key, value] of Object.entries(legend)) {
    if (!oldKeys.has(key) && !(key in next)) next[key] = value
  }
  return next
}

/**
 * Converts data of an older format (letters A, R, C, I) to format v2 (V, A, B, I): the values of
 * all task assignments, the format identifier and – if present – `raciLegend`. Everything else
 * stays untouched, in the same key order. Data in format v2 or of an unknown format is returned
 * as is (validation then reports problems).
 */
export function migrateToV2(data: unknown): { data: unknown; migrated: boolean } {
  if (!isRecord(data) || typeof data.schema !== 'string' || !OLD_SCHEMA_IDS.includes(data.schema)) {
    return { data, migrated: false }
  }
  const next: Record<string, unknown> = { ...data, schema: SCHEMA_ID }
  if (Array.isArray(data.sections)) next.sections = data.sections.map(convertSection)
  if (isRecord(data.raciLegend)) next.raciLegend = convertLegend(data.raciLegend)
  return { data: next, migrated: true }
}
