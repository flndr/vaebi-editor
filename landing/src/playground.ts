import type { RaciCellValue, RaciTask } from '@/features/raci/raci.types'

/** The tools of the playground: one per letter, plus "–" to clear a cell. */
export type Tool = 'V' | 'A' | 'E' | 'B' | 'I' | 'clear'

export const TOOLS: readonly Tool[] = ['V', 'A', 'E', 'B', 'I', 'clear']

/**
 * Applies a tool to one cell of a task; each letter toggles. V and A combine to V/A (as V then A in
 * the editor); B and I replace the cell. E is not a cell value but the task's decision authority:
 * at most one role holds it, so giving it to a role takes it from the previous one. Without effect
 * the task itself is returned.
 */
export function applyTool(task: RaciTask, roleId: string, tool: Tool): RaciTask {
  const value: RaciCellValue = task.assignments[roleId] ?? ''
  if (tool === 'E') return task.decisionAuthority === roleId ? withoutDecision(task) : { ...task, decisionAuthority: roleId }
  if (tool === 'clear') {
    return withValue(task.decisionAuthority === roleId ? withoutDecision(task) : task, roleId, '')
  }
  return withValue(task, roleId, toggled(value, tool))
}

function toggled(value: RaciCellValue, letter: 'V' | 'A' | 'B' | 'I'): RaciCellValue {
  if (letter === 'B' || letter === 'I') return value === letter ? '' : letter
  const other = letter === 'V' ? 'A' : 'V'
  if (value === 'V/A') return other
  if (value === other) return 'V/A'
  return value === letter ? '' : letter
}

/** The task without E (the field is removed, not left empty). */
function withoutDecision(task: RaciTask): RaciTask {
  const rest = { ...task }
  delete rest.decisionAuthority
  return rest
}

function withValue(task: RaciTask, roleId: string, value: RaciCellValue): RaciTask {
  if ((task.assignments[roleId] ?? '') === value) return task
  return { ...task, assignments: { ...task.assignments, [roleId]: value } }
}
