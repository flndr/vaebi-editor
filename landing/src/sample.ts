import sampleText from '../../beispiele/website-relaunch.json?raw'
import { compareDocuments, describeTaskChange } from '@/features/raci/raci.diff'
import { parseRaciJson } from '@/features/raci/raci.io'
import { formatTaskId, lastTaskNumber } from '@/features/raci/raci.numbering'
import { NEW_TASK_TITLE } from '@/features/raci/raci.operations'
import { computeRoleStats } from '@/features/raci/raci.roles'
import type { RoleStats } from '@/features/raci/raci.roles'
import type { RaciDocument, RaciTask } from '@/features/raci/raci.types'
import { getDefaultTaskStatus } from '@/features/raci/raci.workflow'

// The invented sample „Website-Relaunch“ – the only data this page shows (as in the README screenshots).

function parseSample(text: string): RaciDocument {
  const result = parseRaciJson(text)
  if (!result.ok) throw new Error(`Invalid sample:\n${result.errors.join('\n')}`)
  return result.doc
}

export const SAMPLE: RaciDocument = parseSample(sampleText)

export const SAMPLE_TASKS: readonly RaciTask[] = SAMPLE.sections.flatMap((section) => section.tasks)

const FIRST_SECTION = SAMPLE.sections[0]!

/**
 * The playground: the first three tasks of Themenbereich 1 and a new, empty task with the next free
 * number of that Themenbereich – as „Zeile hinzufügen“ would create it.
 */
export const PLAYGROUND_START: readonly RaciTask[] = [
  ...FIRST_SECTION.tasks.slice(0, 3),
  {
    id: formatTaskId(1, lastTaskNumber(SAMPLE, 1) + 1),
    title: NEW_TASK_TITLE,
    assignments: {},
    status: getDefaultTaskStatus(SAMPLE),
  },
]

/** The sample with the playground's tasks in place of the first ones of Themenbereich 1. */
function withPlayground(tasks: readonly RaciTask[]): RaciDocument {
  return { ...SAMPLE, sections: [{ ...FIRST_SECTION, tasks: [...tasks] }] }
}

const PLAYGROUND_BASE = withPlayground(PLAYGROUND_START)

/**
 * Applies one of the editor's operations (`setCellState`, `setAssignment`, …) to the playground's
 * tasks. Without effect the tasks themselves are returned.
 */
export function updatePlayground(tasks: RaciTask[], operation: (doc: RaciDocument) => RaciDocument): RaciTask[] {
  const doc = withPlayground(tasks)
  const next = operation(doc)
  return next === doc ? tasks : next.sections[0]!.tasks
}

export interface TaskChanges {
  task: RaciTask
  sentences: string[]
}

/** What changed in the playground, in the sentences of the editor's comparison. */
export function playgroundChanges(tasks: readonly RaciTask[]): TaskChanges[] {
  const comparison = compareDocuments(PLAYGROUND_BASE, withPlayground(tasks))
  return comparison.tasks.flatMap((diff) => {
    if (diff.kind !== 'changed') return []
    const task = tasks.find((candidate) => candidate.id === diff.task.id)
    if (!task) return []
    return [{ task, sentences: diff.changes.map((change) => describeTaskChange(change, comparison.roleNames)) }]
  })
}

/**
 * Statistics of every role over the whole sample, with the playground's tasks in place of the
 * original ones; the new task counts once it has any assignment.
 */
export function sampleRoleStats(tasks: readonly RaciTask[]): { stats: Record<string, RoleStats>; total: number } {
  const byId = new Map(tasks.map((task) => [task.id, task]))
  const all = SAMPLE_TASKS.map((task) => byId.get(task.id) ?? task)
  const fresh = tasks.filter((task) => !SAMPLE_TASKS.some((existing) => existing.id === task.id))
  for (const task of fresh) {
    if (task.decisionAuthority || Object.values(task.assignments).some(Boolean)) all.push(task)
  }
  return { stats: computeRoleStats(all, SAMPLE.roles), total: all.length }
}
