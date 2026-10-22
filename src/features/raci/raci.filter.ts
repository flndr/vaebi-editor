import { taskNumber } from './raci.numbering'
import type { RaciDocument, RaciSection, RaciTask } from './raci.types'
import { getTaskIssues, isAccountable } from './raci.validation'

/** `incomplete`: breaks a rule – not exactly one V, no A, or E without a named decision. */
export type TaskShowFilter = 'all' | 'incomplete'

export interface TaskFilter {
  /** `null` shows all sections ("Alle Aufgaben"). */
  sectionId: string | null
  query: string
  show: TaskShowFilter
  /** Only tasks with one of these statuses; empty or omitted shows all statuses. */
  statuses?: readonly string[]
  /**
   * Only tasks whose decision authority (E) lies with one of these roles; `NO_DECISION` selects
   * tasks without E. Empty or omitted shows all.
   */
  decisions?: readonly string[]
  /**
   * Only tasks where one of these roles is accountable (V or V/A); `NO_ACCOUNTABLE` selects tasks
   * without V. Empty or omitted shows all.
   */
  accountables?: readonly string[]
}

/** Filter key for tasks without decision authority (E). */
export const NO_DECISION = '\u0000none'

/** Filter key for tasks without a role with V. */
export const NO_ACCOUNTABLE = '\u0000none'

/** Filter keys of a task for the V filter: its roles with V (more than one breaks the rules), or `NO_ACCOUNTABLE`. */
function accountableKeys(task: RaciTask, roleIds: readonly string[]): string[] {
  const keys = roleIds.filter((roleId) => isAccountable(task.assignments[roleId]))
  return keys.length > 0 ? keys : [NO_ACCOUNTABLE]
}

export interface TaskGroup {
  section: RaciSection
  tasks: RaciTask[]
}

export interface FilterResult {
  /** Visible tasks grouped by section; empty sections are only included while nothing is filtered. */
  groups: TaskGroup[]
  /** Matches per section for search and the show filter, ignoring the section filter. */
  countsBySection: Record<string, number>
  totalCount: number
  /** Tasks per status in the selected section(s) for search and the show filter, ignoring the status filter. */
  countsByStatus: Record<string, number>
  /** Tasks per decision-authority role (or `NO_DECISION`), counted like `countsByStatus`. */
  countsByDecision: Record<string, number>
  /** Tasks per role with V (or `NO_ACCOUNTABLE`), counted like `countsByStatus`. */
  countsByAccountable: Record<string, number>
}

function searchTerms(query: string): string[] {
  return query.toLocaleLowerCase('de').split(/\s+/).filter(Boolean)
}

function matchesTerms(task: RaciTask, terms: readonly string[]): boolean {
  if (terms.length === 0) return true
  const haystack = [task.title, task.outcome, task.description].join('\n').toLocaleLowerCase('de')
  // The number ("1.2") or the full ID matches only as a whole, so "1.2" does not find 1.20.
  const number = taskNumber(task.id).toLocaleLowerCase('de')
  const id = task.id.toLocaleLowerCase('de')
  return terms.every((term) => term === number || term === id || haystack.includes(term))
}

/**
 * Case-insensitive search in title, outcome and description, or by number ("1.2") or ID; every
 * word must occur.
 */
export function matchesQuery(task: RaciTask, query: string): boolean {
  return matchesTerms(task, searchTerms(query))
}

export function filterTasks(doc: RaciDocument, filter: TaskFilter): FilterResult {
  const terms = searchTerms(filter.query)
  const statusSet = filter.statuses?.length ? new Set(filter.statuses) : null
  const decisionSet = filter.decisions?.length ? new Set(filter.decisions) : null
  const accountableSet = filter.accountables?.length ? new Set(filter.accountables) : null
  // Without search or filters, empty sections stay visible (e.g. as drop targets).
  const filtering =
    terms.length > 0 || filter.show !== 'all' || statusSet !== null || decisionSet !== null || accountableSet !== null
  const roleIds = doc.roles.map((role) => role.id)
  const decisionKey = (task: RaciTask) => task.decisionAuthority ?? NO_DECISION
  const matchesStatus = (task: RaciTask) => !statusSet || statusSet.has(task.status)
  const matchesDecision = (task: RaciTask) => !decisionSet || decisionSet.has(decisionKey(task))
  const matchesAccountable = (task: RaciTask) =>
    !accountableSet || accountableKeys(task, roleIds).some((key) => accountableSet.has(key))
  const countsBySection: Record<string, number> = {}
  const countsByStatus: Record<string, number> = {}
  const countsByDecision: Record<string, number> = {}
  const countsByAccountable: Record<string, number> = {}
  const groups: TaskGroup[] = []
  let totalCount = 0

  for (const section of doc.sections) {
    const inScope = filter.sectionId === null || filter.sectionId === section.id
    const candidates = section.tasks.filter(
      (task) =>
        matchesTerms(task, terms) &&
        (filter.show === 'all' || getTaskIssues(task, doc.roles).length > 0),
    )
    if (inScope) {
      // Each count ignores its own filter, so the menus show what selecting an option would yield.
      for (const task of candidates) {
        if (matchesDecision(task) && matchesAccountable(task)) {
          countsByStatus[task.status] = (countsByStatus[task.status] ?? 0) + 1
        }
        if (matchesStatus(task) && matchesAccountable(task)) {
          countsByDecision[decisionKey(task)] = (countsByDecision[decisionKey(task)] ?? 0) + 1
        }
        if (matchesStatus(task) && matchesDecision(task)) {
          for (const key of accountableKeys(task, roleIds)) countsByAccountable[key] = (countsByAccountable[key] ?? 0) + 1
        }
      }
    }
    const tasks = candidates.filter((task) => matchesStatus(task) && matchesDecision(task) && matchesAccountable(task))
    countsBySection[section.id] = tasks.length
    totalCount += tasks.length
    if (inScope && (tasks.length > 0 || !filtering)) groups.push({ section, tasks })
  }
  return { groups, countsBySection, totalCount, countsByStatus, countsByDecision, countsByAccountable }
}
