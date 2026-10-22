import type { RaciCellValue, RaciDocument, RaciSection, RaciTask } from './raci.types'
import { carryNumbering, lastTaskNumber } from './raci.numbering'
import { getDefaultTaskStatus } from './raci.workflow'

// All operations are pure: they return a new document and keep untouched objects
// referentially equal, so memoized rows only re-render when their task changed.

export interface TaskLocation {
  task: RaciTask
  section: RaciSection
  sectionIndex: number
  taskIndex: number
}

export interface RemovedTask {
  task: RaciTask
  sectionId: string
  index: number
}

export function findTask(doc: RaciDocument, taskId: string): TaskLocation | undefined {
  for (const [sectionIndex, section] of doc.sections.entries()) {
    const taskIndex = section.tasks.findIndex((task) => task.id === taskId)
    const task = section.tasks[taskIndex]
    if (task) return { task, section, sectionIndex, taskIndex }
  }
  return undefined
}

function replaceSection(
  doc: RaciDocument,
  sectionIndex: number,
  update: (section: RaciSection) => RaciSection,
): RaciDocument {
  return {
    ...doc,
    sections: doc.sections.map((section, index) =>
      index === sectionIndex ? update(section) : section,
    ),
  }
}

function replaceTask(
  doc: RaciDocument,
  taskId: string,
  update: (task: RaciTask) => RaciTask,
): RaciDocument {
  const location = findTask(doc, taskId)
  if (!location) return doc
  const updated = update(location.task)
  if (updated === location.task) return doc
  return replaceSection(doc, location.sectionIndex, (section) => ({
    ...section,
    tasks: section.tasks.map((task, index) => (index === location.taskIndex ? updated : task)),
  }))
}

/**
 * Next free ID in the scheme `RACI-{SS}-{NNN}`. `SS` is taken from the section ID
 * (`S03` → `03`), `NNN` continues after the highest number ever given out with that prefix
 * (across all sections – tasks keep their ID when moved – and including deleted tasks remembered
 * in `numbering`). `reservedIds` covers e.g. a deleted task that can still be restored.
 */
export function nextTaskId(
  doc: RaciDocument,
  sectionId: string,
  reservedIds: Iterable<string> = [],
): string {
  const sectionIndex = doc.sections.findIndex((section) => section.id === sectionId)
  const digits = /\d+/.exec(sectionId)?.[0] ?? String(sectionIndex + 1)
  const prefix = `RACI-${digits.padStart(2, '0')}-`

  const taken = new Set([...doc.sections.flatMap((s) => s.tasks.map((t) => t.id)), ...reservedIds])
  let highest = lastTaskNumber(doc, Number(digits))
  for (const id of taken) {
    if (!id.startsWith(prefix)) continue
    const number = Number(id.slice(prefix.length))
    if (Number.isInteger(number) && number > highest) highest = number
  }

  let candidate: string
  do {
    highest += 1
    candidate = `${prefix}${String(highest).padStart(3, '0')}`
  } while (taken.has(candidate))
  return candidate
}

/** Title of a row added with „Zeile hinzufügen“; it starts selected, ready to be typed over. */
export const NEW_TASK_TITLE = 'Neue Aufgabe'

export interface NewTaskInput {
  sectionId: string
  title: string
  outcome?: string
  description?: string
}

export function addTask(
  doc: RaciDocument,
  input: NewTaskInput,
  reservedIds: Iterable<string> = [],
): { doc: RaciDocument; task: RaciTask } | undefined {
  const sectionIndex = doc.sections.findIndex((section) => section.id === input.sectionId)
  const title = input.title.trim()
  if (sectionIndex === -1 || !title) return undefined

  const outcome = input.outcome?.trim()
  const description = input.description?.trim()
  const task: RaciTask = {
    id: nextTaskId(doc, input.sectionId, reservedIds),
    title,
    ...(outcome ? { outcome } : {}),
    ...(description ? { description } : {}),
    assignments: Object.fromEntries(doc.roles.map((role) => [role.id, ''])),
    status: getDefaultTaskStatus(doc),
    comment: '',
    decisionLog: [],
  }
  return {
    doc: carryNumbering(
      doc,
      replaceSection(doc, sectionIndex, (section) => ({ ...section, tasks: [...section.tasks, task] })),
    ),
    task,
  }
}

export interface TaskPatch {
  title?: string
  outcome?: string
  description?: string
  status?: string
}

/**
 * Applies a patch. Empty titles are rejected (document unchanged); an empty outcome, description
 * or decision subject removes the field, so tasks without them keep the shape of the source file.
 */
export function updateTask(doc: RaciDocument, taskId: string, patch: TaskPatch): RaciDocument {
  return replaceTask(doc, taskId, (task) => {
    const next: RaciTask = { ...task }
    let changed = false

    if (patch.title !== undefined) {
      const title = patch.title.trim()
      if (!title) return task
      if (title !== task.title) {
        next.title = title
        changed = true
      }
    }
    if (patch.outcome !== undefined && patch.outcome !== (task.outcome ?? '')) {
      if (patch.outcome === '') delete next.outcome
      else next.outcome = patch.outcome
      changed = true
    }
    if (patch.description !== undefined && patch.description !== (task.description ?? '')) {
      if (patch.description === '') delete next.description
      else next.description = patch.description
      changed = true
    }
    if (patch.status !== undefined && patch.status !== task.status) {
      next.status = patch.status
      changed = true
    }
    return changed ? next : task
  })
}

export function renameTask(doc: RaciDocument, taskId: string, title: string): RaciDocument {
  return updateTask(doc, taskId, { title })
}

export function setAssignment(
  doc: RaciDocument,
  taskId: string,
  roleId: string,
  value: RaciCellValue,
): RaciDocument {
  if (!doc.roles.some((role) => role.id === roleId)) return doc
  return replaceTask(doc, taskId, (task) =>
    task.assignments[roleId] === value
      ? task
      : { ...task, assignments: { ...task.assignments, [roleId]: value } },
  )
}

/** Role with decision authority (E), or `null`. */
export function decisionAuthorityOf(task: RaciTask): string | null {
  return task.decisionAuthority ?? null
}

/**
 * Gives a role the decision authority (E) of a task, or removes it with `null`. A task has at most
 * one E: giving it to another role takes it from the previous one. Independent of the values.
 * Without E the field is omitted, so tasks keep the shape of the source file.
 */
export function setDecisionAuthority(doc: RaciDocument, taskId: string, roleId: string | null): RaciDocument {
  if (roleId !== null && !doc.roles.some((role) => role.id === roleId)) return doc
  return replaceTask(doc, taskId, (task) => {
    if (decisionAuthorityOf(task) === roleId) return task
    const next: RaciTask = { ...task }
    if (roleId === null) delete next.decisionAuthority
    else next.decisionAuthority = roleId
    return next
  })
}

/**
 * Sets a cell in one step – value and decision authority, e.g. "V + E" from the cell menu.
 * `decision: true` gives this role E (taking it from another role); `false` removes E only if this
 * role has it.
 */
export function setCellState(
  doc: RaciDocument,
  taskId: string,
  roleId: string,
  value: RaciCellValue,
  decision: boolean,
): RaciDocument {
  const withValue = setAssignment(doc, taskId, roleId, value)
  const task = findTask(withValue, taskId)?.task
  if (!task) return doc
  if (decision) return setDecisionAuthority(withValue, taskId, roleId)
  return decisionAuthorityOf(task) === roleId ? setDecisionAuthority(withValue, taskId, null) : withValue
}

/** Gives the role E, or removes it if the role already has it. */
export function toggleDecisionAuthority(doc: RaciDocument, taskId: string, roleId: string): RaciDocument {
  const location = findTask(doc, taskId)
  if (!location) return doc
  return setDecisionAuthority(doc, taskId, decisionAuthorityOf(location.task) === roleId ? null : roleId)
}

/** Moves the task object unchanged (same ID and assignments) to the end of the target section. */
export function moveTask(doc: RaciDocument, taskId: string, targetSectionId: string): RaciDocument {
  const location = findTask(doc, taskId)
  const targetIndex = doc.sections.findIndex((section) => section.id === targetSectionId)
  if (!location || targetIndex === -1 || targetIndex === location.sectionIndex) return doc

  return {
    ...doc,
    sections: doc.sections.map((section, index) => {
      if (index === location.sectionIndex) {
        return { ...section, tasks: section.tasks.filter((task) => task.id !== taskId) }
      }
      if (index === targetIndex) return { ...section, tasks: [...section.tasks, location.task] }
      return section
    }),
  }
}

/**
 * Places a task at `index` in the target section (the same or another one), e.g. after drag and
 * drop. `index` is the final position among the target section's tasks; the task is unchanged.
 */
export function placeTask(doc: RaciDocument, taskId: string, targetSectionId: string, index: number): RaciDocument {
  const location = findTask(doc, taskId)
  const target = doc.sections.find((section) => section.id === targetSectionId)
  if (!location || !target) return doc
  if (location.section.id === targetSectionId && location.taskIndex === index) return doc

  const sections = doc.sections.map((section) =>
    section.id === location.section.id
      ? { ...section, tasks: section.tasks.filter((task) => task.id !== taskId) }
      : section,
  )
  return {
    ...doc,
    sections: sections.map((section) => {
      if (section.id !== targetSectionId) return section
      const position = Math.max(0, Math.min(index, section.tasks.length))
      return { ...section, tasks: section.tasks.toSpliced(position, 0, location.task) }
    }),
  }
}

/**
 * Copies title, outcome, description, assignments and decision authority into a new draft task
 * inserted after the original.
 */
export function duplicateTask(
  doc: RaciDocument,
  taskId: string,
  reservedIds: Iterable<string> = [],
): { doc: RaciDocument; task: RaciTask } | undefined {
  const location = findTask(doc, taskId)
  if (!location) return undefined
  const { task: original } = location

  const task: RaciTask = {
    id: nextTaskId(doc, location.section.id, reservedIds),
    title: original.title,
    ...(original.outcome !== undefined ? { outcome: original.outcome } : {}),
    ...(original.description !== undefined ? { description: original.description } : {}),
    assignments: { ...original.assignments },
    ...(original.decisionAuthority ? { decisionAuthority: original.decisionAuthority } : {}),
    status: getDefaultTaskStatus(doc),
    comment: '',
    decisionLog: [],
  }
  return {
    doc: carryNumbering(
      doc,
      replaceSection(doc, location.sectionIndex, (section) => ({
        ...section,
        tasks: section.tasks.toSpliced(location.taskIndex + 1, 0, task),
      })),
    ),
    task,
  }
}

export function deleteTask(
  doc: RaciDocument,
  taskId: string,
): { doc: RaciDocument; removed: RemovedTask } | undefined {
  const location = findTask(doc, taskId)
  if (!location) return undefined
  // The number of the deleted task is remembered, so it is not given out again.
  return {
    doc: carryNumbering(
      doc,
      replaceSection(doc, location.sectionIndex, (section) => ({
        ...section,
        tasks: section.tasks.filter((task) => task.id !== taskId),
      })),
    ),
    removed: { task: location.task, sectionId: location.section.id, index: location.taskIndex },
  }
}

/** Re-inserts a deleted task at its former position (no-op if its section is gone or its ID is taken). */
export function restoreTask(doc: RaciDocument, removed: RemovedTask): RaciDocument {
  const sectionIndex = doc.sections.findIndex((section) => section.id === removed.sectionId)
  if (sectionIndex === -1 || findTask(doc, removed.task.id)) return doc
  return carryNumbering(
    doc,
    replaceSection(doc, sectionIndex, (section) => ({
      ...section,
      tasks: section.tasks.toSpliced(Math.min(removed.index, section.tasks.length), 0, removed.task),
    })),
  )
}
