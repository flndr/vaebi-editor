import type { RaciDocument, RaciRole, RaciSection, RaciTask } from './raci.types'
import { carryNumbering, formatSectionId, lastSectionNumber } from './raci.numbering'
import { getTaskStatuses } from './raci.workflow'

// Structural changes: roles (columns), Themenbereiche, document metadata and task statuses.
// Pure and immutable like raci.operations.ts. Invalid input leaves the document unchanged;
// the dialogs use the validate* helpers to show the reasons.

function mapAllTasks(doc: RaciDocument, update: (task: RaciTask) => RaciTask): RaciSection[] {
  return doc.sections.map((section) => ({ ...section, tasks: section.tasks.map(update) }))
}

function moveItem<T>(items: readonly T[], index: number, delta: -1 | 1): T[] | undefined {
  const target = index + delta
  if (index < 0 || target < 0 || target >= items.length) return undefined
  const next = [...items]
  ;[next[index], next[target]] = [next[target]!, next[index]!]
  return next
}

// --- Roles ----------------------------------------------------------------------------------

export interface RoleInput {
  id: string
  name: string
  description?: string
}

export type RoleErrors = Partial<Record<'id' | 'name', string>>

/** Field errors for a new role, or for the role `currentId` being edited. */
export function validateRoleInput(doc: RaciDocument, input: RoleInput, currentId?: string): RoleErrors {
  const errors: RoleErrors = {}
  const id = input.id.trim()
  if (!id) errors.id = 'Bitte ein Kürzel eingeben.'
  else if (id !== currentId && doc.roles.some((role) => role.id === id)) {
    errors.id = `Das Kürzel „${id}“ ist bereits vergeben.`
  }
  if (!input.name.trim()) errors.name = 'Bitte einen Namen eingeben.'
  return errors
}

const isValid = (errors: object) => Object.keys(errors).length === 0

function roleFromInput(input: RoleInput, base?: RaciRole): RaciRole {
  const description = input.description?.trim()
  const role: RaciRole = { ...base, id: input.id.trim(), name: input.name.trim() }
  if (description) role.description = description
  else delete role.description
  return role
}

/** Appends a role; every task gets an empty assignment for it. */
export function addRole(doc: RaciDocument, input: RoleInput): RaciDocument {
  if (!isValid(validateRoleInput(doc, input))) return doc
  const role = roleFromInput(input)
  return {
    ...doc,
    roles: [...doc.roles, role],
    sections: mapAllTasks(doc, (task) => ({ ...task, assignments: { ...task.assignments, [role.id]: '' } })),
  }
}

/** Updates a role. A changed ID renames the assignment key in every task (key order kept). */
export function updateRole(doc: RaciDocument, roleId: string, input: RoleInput): RaciDocument {
  const index = doc.roles.findIndex((role) => role.id === roleId)
  const current = doc.roles[index]
  if (!current || !isValid(validateRoleInput(doc, input, roleId))) return doc
  const role = roleFromInput(input, current)
  const roles = doc.roles.map((existing, i) => (i === index ? role : existing))
  if (role.id === roleId) return { ...doc, roles }
  return {
    ...doc,
    roles,
    sections: mapAllTasks(doc, (task) => {
      let next = task
      if (roleId in task.assignments) {
        next = {
          ...next,
          assignments: Object.fromEntries(
            Object.entries(task.assignments).map(([key, value]) => [key === roleId ? role.id : key, value]),
          ),
        }
      }
      // The decision authority (E) moves along with the renamed role.
      if (task.decisionAuthority === roleId) next = { ...next, decisionAuthority: role.id }
      return next
    }),
  }
}

/** Moves a role one column to the left (-1) or right (1). */
export function moveRole(doc: RaciDocument, roleId: string, delta: -1 | 1): RaciDocument {
  const roles = moveItem(doc.roles, doc.roles.findIndex((role) => role.id === roleId), delta)
  return roles ? { ...doc, roles } : doc
}

/** Removes a role, its assignments and its decision authority (E, with the named decision) from every task. */
export function deleteRole(doc: RaciDocument, roleId: string): RaciDocument {
  if (!doc.roles.some((role) => role.id === roleId)) return doc
  return {
    ...doc,
    roles: doc.roles.filter((role) => role.id !== roleId),
    sections: mapAllTasks(doc, (task) => {
      let next = task
      if (roleId in task.assignments) {
        next = { ...next, assignments: Object.fromEntries(Object.entries(task.assignments).filter(([key]) => key !== roleId)) }
      }
      if (task.decisionAuthority === roleId) {
        next = { ...next }
        delete next.decisionAuthority
      }
      return next
    }),
  }
}

/** Number of non-empty assignments in a role's column (shown before deleting it). */
export function countRoleAssignments(doc: RaciDocument, roleId: string): number {
  return doc.sections.reduce(
    (sum, section) => sum + section.tasks.filter((task) => Boolean(task.assignments[roleId])).length,
    0,
  )
}

// --- Themenbereiche ---------------------------------------------------------------------------

/** Icon name stored when no specific icon is chosen (the field is then omitted). */
export const DEFAULT_SECTION_ICON = 'folder'

export interface SectionInput {
  title: string
  icon?: string
}

export function validateSectionInput(input: SectionInput): Partial<Record<'title', string>> {
  return input.title.trim() ? {} : { title: 'Bitte einen Titel eingeben.' }
}

/**
 * `S<nn>` continuing after the highest section number ever given out (deleted ones included),
 * e.g. `S09` after `S08`.
 */
export function nextSectionId(doc: RaciDocument): string {
  const ids = new Set(doc.sections.map((section) => section.id))
  let number = lastSectionNumber(doc)
  let id: string
  do {
    number += 1
    id = formatSectionId(number)
  } while (ids.has(id))
  return id
}

function applySectionInput(section: RaciSection, input: SectionInput): RaciSection {
  const next: RaciSection = { ...section, title: input.title.trim() }
  if (input.icon && input.icon !== DEFAULT_SECTION_ICON) next.icon = input.icon
  else delete next.icon
  return next
}

export function addSection(
  doc: RaciDocument,
  input: SectionInput,
): { doc: RaciDocument; section: RaciSection } | undefined {
  if (!isValid(validateSectionInput(input))) return undefined
  const section = applySectionInput({ id: nextSectionId(doc), title: '', tasks: [] }, input)
  return { doc: carryNumbering(doc, { ...doc, sections: [...doc.sections, section] }), section }
}

export function updateSection(doc: RaciDocument, sectionId: string, input: SectionInput): RaciDocument {
  if (!isValid(validateSectionInput(input)) || !doc.sections.some((s) => s.id === sectionId)) return doc
  return {
    ...doc,
    sections: doc.sections.map((section) => (section.id === sectionId ? applySectionInput(section, input) : section)),
  }
}

/** Moves a Themenbereich up (-1) or down (1) in the navigation. */
export function moveSection(doc: RaciDocument, sectionId: string, delta: -1 | 1): RaciDocument {
  const sections = moveItem(doc.sections, doc.sections.findIndex((s) => s.id === sectionId), delta)
  return sections ? { ...doc, sections } : doc
}

/** Places a Themenbereich at `index` (final position), e.g. after drag and drop in the navigation. */
export function placeSection(doc: RaciDocument, sectionId: string, index: number): RaciDocument {
  const from = doc.sections.findIndex((s) => s.id === sectionId)
  const to = Math.max(0, Math.min(index, doc.sections.length - 1))
  if (from === -1 || from === to) return doc
  const sections = doc.sections.filter((s) => s.id !== sectionId)
  return { ...doc, sections: sections.toSpliced(to, 0, doc.sections[from]!) }
}

/**
 * Deletes a Themenbereich. With `moveTasksTo`, its tasks are appended to that Themenbereich
 * unchanged (same IDs); otherwise they are deleted with it.
 */
export function deleteSection(
  doc: RaciDocument,
  sectionId: string,
  options: { moveTasksTo?: string } = {},
): RaciDocument {
  const section = doc.sections.find((s) => s.id === sectionId)
  if (!section) return doc
  const target = options.moveTasksTo
  if (target !== undefined && (target === sectionId || !doc.sections.some((s) => s.id === target))) return doc
  // Numbers of the section (and of tasks deleted with it) are remembered, so they are not given out again.
  return carryNumbering(doc, {
    ...doc,
    sections: doc.sections
      .filter((s) => s.id !== sectionId)
      .map((s) => (s.id === target ? { ...s, tasks: [...s.tasks, ...section.tasks] } : s)),
  })
}

// --- Document metadata ------------------------------------------------------------------------

export interface DocumentMeta {
  title: string
  version: string
  status: string
}

export function validateDocumentMeta(meta: DocumentMeta): Partial<Record<'title', string>> {
  return meta.title.trim() ? {} : { title: 'Bitte einen Titel eingeben.' }
}

export function updateDocumentMeta(doc: RaciDocument, meta: DocumentMeta): RaciDocument {
  if (!isValid(validateDocumentMeta(meta))) return doc
  const next = { title: meta.title.trim(), version: meta.version.trim(), status: meta.status.trim() }
  if (next.title === doc.title && next.version === doc.version && next.status === doc.status) return doc
  return { ...doc, ...next }
}

// --- Task statuses ----------------------------------------------------------------------------

/** One row of the status editor; `original` links an edited row to its previous value. */
export interface StatusRow {
  original?: string
  value: string
}

/** Error for the whole list, or `undefined` if it is valid. */
export function validateStatusRows(rows: readonly StatusRow[], defaultStatus: string): string | undefined {
  const values = rows.map((row) => row.value.trim())
  if (values.length === 0) return 'Mindestens ein Status ist erforderlich.'
  if (values.some((value) => !value)) return 'Statusbezeichnungen dürfen nicht leer sein.'
  const duplicate = values.find((value, index) => values.indexOf(value) !== index)
  if (duplicate) return `Der Status „${duplicate}“ ist doppelt vorhanden.`
  if (!values.includes(defaultStatus.trim())) return 'Bitte einen Standardstatus auswählen.'
  return undefined
}

/** Tasks whose status disappears from the list (they receive the default status). */
export function countTasksWithRemovedStatus(doc: RaciDocument, rows: readonly StatusRow[]): number {
  const kept = new Set(rows.map((row) => row.original).filter(Boolean))
  const removed = new Set(getTaskStatuses(doc).filter((status) => !kept.has(status)))
  return doc.sections.reduce((sum, s) => sum + s.tasks.filter((task) => removed.has(task.status)).length, 0)
}

/**
 * Replaces the selectable task statuses. Renamed statuses are renamed in all tasks; tasks with
 * a removed status get the default status. Other `workflow` fields are kept.
 */
export function updateTaskStatuses(doc: RaciDocument, rows: readonly StatusRow[], defaultStatus: string): RaciDocument {
  if (validateStatusRows(rows, defaultStatus)) return doc
  const fallback = defaultStatus.trim()
  const renames = new Map<string, string>()
  for (const row of rows) if (row.original !== undefined) renames.set(row.original, row.value.trim())
  const removed = new Set(getTaskStatuses(doc).filter((status) => !renames.has(status)))

  return {
    ...doc,
    workflow: {
      ...doc.workflow,
      recommendedStatuses: rows.map((row) => row.value.trim()),
      defaultTaskStatus: fallback,
    },
    sections: mapAllTasks(doc, (task) => {
      const status = renames.get(task.status) ?? (removed.has(task.status) ? fallback : task.status)
      return status === task.status ? task : { ...task, status }
    }),
  }
}
