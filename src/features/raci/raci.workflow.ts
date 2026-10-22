import type { RaciDocument } from './raci.types'

export const DEFAULT_TASK_STATUSES = ['Entwurf', 'In Diskussion', 'Beschlossen'] as const

/**
 * Selectable task statuses (`workflow.recommendedStatuses`, or the defaults). The returned array
 * keeps its identity across task edits, so memoized rows are not re-rendered needlessly.
 */
export function getTaskStatuses(doc: RaciDocument): readonly string[] {
  const statuses = doc.workflow?.recommendedStatuses
  return statuses && statuses.length > 0 ? statuses : DEFAULT_TASK_STATUSES
}

/** Status of new tasks: `workflow.defaultTaskStatus` if it is selectable, otherwise the first status. */
export function getDefaultTaskStatus(doc: RaciDocument): string {
  const statuses = getTaskStatuses(doc)
  const preferred = doc.workflow?.defaultTaskStatus
  return preferred && statuses.includes(preferred) ? preferred : (statuses[0] ?? 'Entwurf')
}
