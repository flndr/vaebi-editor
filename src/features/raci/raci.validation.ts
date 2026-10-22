import type { z } from 'zod'
import type { RaciDocument, RaciRole, RaciSection, RaciTask } from './raci.types'

/**
 * What can be missing or wrong in a task's assignments. Rules: exactly one role with V
 * (Ergebnisverantwortung) and at least one with A (Ausführung) – V/A counts for both.
 */
export type TaskIssue = { kind: 'noV' } | { kind: 'multipleV'; roleIds: string[] } | { kind: 'noA' }

/** Ergebnisverantwortung: `V` or `V/A`. */
export function isAccountable(value: string | undefined): boolean {
  return value === 'V' || value === 'V/A'
}

/** Ausführung: `A` or `V/A`. */
export function isExecuting(value: string | undefined): boolean {
  return value === 'A' || value === 'V/A'
}

/** All issues of a task (empty if it follows the rules). Only roles in `roles` count. */
export function getTaskIssues(task: RaciTask, roles: readonly RaciRole[]): TaskIssue[] {
  const issues: TaskIssue[] = []
  const accountable = roles.filter((role) => isAccountable(task.assignments[role.id])).map((role) => role.id)
  if (accountable.length === 0) issues.push({ kind: 'noV' })
  if (accountable.length > 1) issues.push({ kind: 'multipleV', roleIds: accountable })
  if (!roles.some((role) => isExecuting(task.assignments[role.id]))) issues.push({ kind: 'noA' })
  return issues
}

export function describeTaskIssue(issue: TaskIssue): string {
  switch (issue.kind) {
    case 'noV':
      return 'Keine ergebnisverantwortliche Rolle (V) zugeordnet'
    case 'multipleV':
      return `Mehrere ergebnisverantwortliche Rollen (V): ${issue.roleIds.join(', ')}`
    case 'noA':
      return 'Keine ausführende Rolle (A) zugeordnet'
  }
}

export interface AccountabilitySummary {
  /** Tasks with at least one issue. */
  tasks: number
  noV: number
  multipleV: number
  noA: number
}

export function summarizeAccountability(
  tasks: readonly RaciTask[],
  roles: readonly RaciRole[],
): AccountabilitySummary {
  const summary: AccountabilitySummary = { tasks: 0, noV: 0, multipleV: 0, noA: 0 }
  for (const task of tasks) {
    const issues = getTaskIssues(task, roles)
    if (issues.length > 0) summary.tasks += 1
    for (const issue of issues) summary[issue.kind] += 1
  }
  return summary
}

/** Number of tasks with at least one issue, per section ID (0 for complete sections). */
export function countIncompleteBySection(
  sections: readonly RaciSection[],
  roles: readonly RaciRole[],
): Record<string, number> {
  return Object.fromEntries(
    sections.map((section) => [
      section.id,
      section.tasks.filter((task) => getTaskIssues(task, roles).length > 0).length,
    ]),
  )
}

export function allTasks(doc: RaciDocument): RaciTask[] {
  return doc.sections.flatMap((section) => section.tasks)
}

// --- Import error formatting -------------------------------------------------------------

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function idOf(value: unknown): string | undefined {
  return isRecord(value) && typeof value.id === 'string' && value.id ? value.id : undefined
}

/** Turns a Zod issue path into a readable German location, e.g. `Themenbereich S03 › Aufgabe RACI-03-005 › Rolle RED`. */
function describePath(path: readonly PropertyKey[], input: unknown): string {
  const parts: string[] = []
  let current: unknown = input
  for (let i = 0; i < path.length; i++) {
    const key = path[i]
    const next = path[i + 1]
    const container = isRecord(current) ? current[String(key)] : undefined

    if ((key === 'sections' || key === 'tasks' || key === 'roles') && typeof next === 'number') {
      const item = Array.isArray(container) ? container[next] : undefined
      const label = { sections: 'Themenbereich', tasks: 'Aufgabe', roles: 'Rolle' }[key]
      parts.push(`${label} ${idOf(item) ?? `#${next + 1}`}`)
      current = item
      i++
    } else if (key === 'assignments' && next !== undefined) {
      parts.push(`Rolle ${String(next)}`)
      break
    } else {
      parts.push(`„${String(key)}“`)
      current = container
    }
  }
  return parts.length > 0 ? parts.join(' › ') : 'Dokument'
}

function valueAtPath(input: unknown, path: readonly PropertyKey[]): unknown {
  let current = input
  for (const key of path) {
    if (!isRecord(current)) return undefined
    current = current[String(key)]
  }
  return current
}

export function formatSchemaIssues(error: z.ZodError, input: unknown): string[] {
  return error.issues.map((issue) => {
    const location = describePath(issue.path, input)
    const missing =
      issue.code === 'invalid_type' && valueAtPath(input, issue.path) === undefined
    const message = missing ? 'Pflichtfeld fehlt' : issue.message
    return `${location}: ${message}`
  })
}
