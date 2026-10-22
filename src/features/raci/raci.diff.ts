import { sectionNumber, taskNumber } from './raci.numbering'
import type { RaciCellValue, RaciDocument, RaciRole, RaciSection, RaciTask } from './raci.types'

// Compares two versions of a matrix and describes the differences in plain German, for readers
// who do not know the data format. Tasks, Themenbereiche and roles are matched by their IDs
// (which never change); what has no partner by ID is matched by a unique title or name instead,
// e.g. after renumbering or a changed role abbreviation.

export interface SectionRef {
  id: string
  /** Number shown in the app ("1"). */
  number: string
  title: string
}

export interface TaskRef {
  id: string
  /** Number shown in the app ("1.2"). */
  number: string
  title: string
  section: SectionRef
}

export type TaskChange =
  | { kind: 'text'; field: 'title' | 'outcome' | 'description'; before: string; after: string }
  | { kind: 'status'; before: string; after: string }
  | { kind: 'moved'; before: SectionRef; after: SectionRef }
  | { kind: 'assignment'; roleId: string; before: RaciCellValue; after: RaciCellValue }
  | { kind: 'decision'; before: string | null; after: string | null }

export type TaskDiff =
  | { kind: 'added'; task: TaskRef; after: RaciTask }
  | { kind: 'removed'; task: TaskRef; before: RaciTask }
  | { kind: 'changed'; task: TaskRef; changes: TaskChange[] }

export type RoleDiff =
  | { kind: 'added'; role: RaciRole }
  | { kind: 'removed'; role: RaciRole }
  | { kind: 'changed'; before: RaciRole; after: RaciRole }

export type SectionDiff =
  | { kind: 'added'; section: SectionRef }
  | { kind: 'removed'; section: SectionRef }
  | { kind: 'renamed'; before: SectionRef; after: SectionRef }

export interface DocumentChange {
  field: 'title' | 'version' | 'status'
  before: string
  after: string
}

export interface Comparison {
  document: DocumentChange[]
  roles: RoleDiff[]
  sections: SectionDiff[]
  /** Tasks in the order of the newer version; removed ones at their former place. */
  tasks: TaskDiff[]
  /** Roles of the newer version and the removed ones (to name roles in sentences). */
  roleNames: Readonly<Record<string, string>>
}

const sectionRef = (section: RaciSection, index: number): SectionRef => ({
  id: section.id,
  number: sectionNumber(section.id, index),
  title: section.title,
})

interface Located {
  task: RaciTask
  ref: TaskRef
}

function locateTasks(doc: RaciDocument): Located[] {
  return doc.sections.flatMap((section, index) =>
    section.tasks.map((task) => ({
      task,
      ref: { id: task.id, number: taskNumber(task.id), title: task.title, section: sectionRef(section, index) },
    })),
  )
}

/**
 * Pairs items of two lists (before → after) in three passes: same ID and key (title, name);
 * then the same key if it is unique on both sides (new numbers, changed abbreviation); then the
 * same ID (changed title). Renumbering gives IDs to other tasks, so the ID alone comes last.
 */
function pair<T>(before: readonly T[], after: readonly T[], id: (item: T) => string, key: (item: T) => string): Map<T, T> {
  const pairs = new Map<T, T>()
  const paired = new Set<T>()
  const match = (by: (item: T) => string, uniqueOnly: boolean) => {
    const index = new Map<string, T | null>()
    for (const item of after) {
      if (paired.has(item)) continue
      index.set(by(item), uniqueOnly && index.has(by(item)) ? null : item)
    }
    const seen = new Map<string, number>()
    const open = before.filter((item) => !pairs.has(item))
    for (const item of open) seen.set(by(item), (seen.get(by(item)) ?? 0) + 1)
    for (const item of open) {
      const partner = index.get(by(item))
      if (!partner || paired.has(partner) || (uniqueOnly && seen.get(by(item))! > 1)) continue
      pairs.set(item, partner)
      paired.add(partner)
    }
  }
  match((item) => `${id(item)}\u0000${key(item)}`, false)
  match(key, true)
  match(id, false)
  return pairs
}

const normalized = (text: string | undefined) => (text ?? '').trim()

function compareTask(before: Located, after: Located, roleIds: ReadonlyMap<string, string>, roles: readonly string[]) {
  const changes: TaskChange[] = []
  if (before.ref.section.id !== after.ref.section.id) {
    changes.push({ kind: 'moved', before: before.ref.section, after: after.ref.section })
  }
  for (const field of ['title', 'outcome', 'description'] as const) {
    const old = normalized(before.task[field])
    const now = normalized(after.task[field])
    if (old !== now) changes.push({ kind: 'text', field, before: old, after: now })
  }
  if (before.task.status !== after.task.status) {
    changes.push({ kind: 'status', before: before.task.status, after: after.task.status })
  }
  // Assignments of the earlier version, keyed by the role IDs of the newer one.
  const oldValues: Record<string, RaciCellValue> = {}
  for (const [roleId, value] of Object.entries(before.task.assignments)) {
    const mapped = roleIds.get(roleId)
    if (mapped) oldValues[mapped] = value
  }
  for (const roleId of roles) {
    const old = oldValues[roleId] ?? ''
    const now = after.task.assignments[roleId] ?? ''
    if (old !== now) changes.push({ kind: 'assignment', roleId, before: old, after: now })
  }
  const oldDecision = before.task.decisionAuthority ? (roleIds.get(before.task.decisionAuthority) ?? null) : null
  const newDecision = after.task.decisionAuthority ?? null
  if (oldDecision !== newDecision) changes.push({ kind: 'decision', before: oldDecision, after: newDecision })
  return changes
}

/** What changed from `before` to `after`. */
export function compareDocuments(before: RaciDocument, after: RaciDocument): Comparison {
  const document = (['title', 'version', 'status'] as const)
    .filter((field) => normalized(before[field]) !== normalized(after[field]))
    .map((field) => ({ field, before: normalized(before[field]), after: normalized(after[field]) }))

  // Roles: by ID, else by name (a changed abbreviation).
  const rolePairs = pair(before.roles, after.roles, (role) => role.id, (role) => normalized(role.name))
  const roleIds = new Map([...rolePairs].map(([old, now]) => [old.id, now.id]))
  const pairedRoles = new Set(rolePairs.values())
  const roles: RoleDiff[] = [
    ...[...rolePairs]
      .filter(([old, now]) => old.id !== now.id || normalized(old.name) !== normalized(now.name) || normalized(old.description) !== normalized(now.description))
      .map(([old, now]): RoleDiff => ({ kind: 'changed', before: old, after: now })),
    ...after.roles.filter((role) => !pairedRoles.has(role)).map((role): RoleDiff => ({ kind: 'added', role })),
    ...before.roles.filter((role) => !rolePairs.has(role)).map((role): RoleDiff => ({ kind: 'removed', role })),
  ]
  const roleNames = Object.fromEntries([...before.roles, ...after.roles].map((role) => [role.id, normalized(role.name) || role.id]))

  // Themenbereiche: by ID, else by title.
  const oldSections = before.sections.map(sectionRef)
  const newSections = after.sections.map(sectionRef)
  const sectionPairs = pair(oldSections, newSections, (section) => section.id, (section) => normalized(section.title))
  const pairedSections = new Set(sectionPairs.values())
  const sections: SectionDiff[] = [
    ...[...sectionPairs]
      .filter(([old, now]) => normalized(old.title) !== normalized(now.title))
      .map(([old, now]): SectionDiff => ({ kind: 'renamed', before: old, after: now })),
    ...newSections.filter((section) => !pairedSections.has(section)).map((section): SectionDiff => ({ kind: 'added', section })),
    ...oldSections.filter((section) => !sectionPairs.has(section)).map((section): SectionDiff => ({ kind: 'removed', section })),
  ]

  // Tasks: by ID, else by title.
  const oldTasks = locateTasks(before)
  const newTasks = locateTasks(after)
  const taskPairs = pair(oldTasks, newTasks, (entry) => entry.task.id, (entry) => normalized(entry.task.title))
  const oldByNew = new Map([...taskPairs].map(([old, now]) => [now, old]))
  // A section moved or renamed counts by its partner, not by ID.
  const sameSection = new Map([...sectionPairs].map(([old, now]) => [old.id, now.id]))
  const roleOrder = after.roles.map((role) => role.id)

  const tasks: TaskDiff[] = []
  const removed = oldTasks.filter((entry) => !taskPairs.has(entry))
  for (const entry of newTasks) {
    const old = oldByNew.get(entry)
    if (!old) {
      tasks.push({ kind: 'added', task: entry.ref, after: entry.task })
      continue
    }
    const changes = compareTask(old, entry, roleIds, roleOrder).filter(
      (change) => change.kind !== 'moved' || sameSection.get(change.before.id) !== change.after.id,
    )
    if (changes.length > 0) tasks.push({ kind: 'changed', task: entry.ref, changes })
  }
  // Removed tasks go to the end of their former Themenbereich (if it still exists, else last).
  const sectionOrder = new Map(after.sections.map((section, index) => [section.id, index]))
  const orderOf = (sectionId: string | undefined) => (sectionId === undefined ? Infinity : (sectionOrder.get(sectionId) ?? Infinity))
  for (const entry of removed) {
    const order = orderOf(sameSection.get(entry.ref.section.id))
    const next = tasks.findIndex((diff) => orderOf(diff.kind === 'removed' ? sameSection.get(diff.task.section.id) : diff.task.section.id) > order)
    const diff: TaskDiff = { kind: 'removed', task: entry.ref, before: entry.task }
    if (next === -1) tasks.push(diff)
    else tasks.splice(next, 0, diff)
  }

  return { document, roles, sections, tasks, roleNames }
}

/** Number of changes, e.g. for "Keine Unterschiede". */
export function countChanges(comparison: Comparison): number {
  return (
    comparison.document.length +
    comparison.roles.length +
    comparison.sections.length +
    comparison.tasks.reduce((sum, diff) => sum + (diff.kind === 'changed' ? diff.changes.length : 1), 0)
  )
}

export interface ChangeSummary {
  addedTasks: number
  removedTasks: number
  changedTasks: number
  assignments: number
  decisions: number
  statuses: number
  texts: number
  moved: number
}

export function summarize(comparison: Comparison): ChangeSummary {
  const summary: ChangeSummary = { addedTasks: 0, removedTasks: 0, changedTasks: 0, assignments: 0, decisions: 0, statuses: 0, texts: 0, moved: 0 }
  for (const diff of comparison.tasks) {
    if (diff.kind === 'added') summary.addedTasks += 1
    else if (diff.kind === 'removed') summary.removedTasks += 1
    else {
      summary.changedTasks += 1
      for (const change of diff.changes) {
        if (change.kind === 'assignment') summary.assignments += 1
        else if (change.kind === 'decision') summary.decisions += 1
        else if (change.kind === 'status') summary.statuses += 1
        else if (change.kind === 'text') summary.texts += 1
        else summary.moved += 1
      }
    }
  }
  return summary
}

// --- Plain sentences -----------------------------------------------------------------------------

const VALUE_PHRASES: Record<RaciCellValue, string> = {
  V: 'verantwortet',
  A: 'führt aus',
  'V/A': 'verantwortet und führt aus',
  B: 'berät',
  I: 'wird informiert',
  '': 'nicht beteiligt',
}

/** The same with "jetzt" in its place: "führt jetzt aus", "wird jetzt informiert". */
const NOW_PHRASES: Record<RaciCellValue, string> = {
  V: 'verantwortet jetzt',
  A: 'führt jetzt aus',
  'V/A': 'verantwortet und führt jetzt aus',
  B: 'berät jetzt',
  I: 'wird jetzt informiert',
  '': 'ist nicht mehr beteiligt',
}

/** What a role does with this value, e.g. "berät"; empty: "nicht beteiligt". */
export function describeValue(value: RaciCellValue): string {
  return VALUE_PHRASES[value]
}

const FIELD_NAMES: Record<'title' | 'outcome' | 'description', string> = {
  title: 'Bezeichnung',
  outcome: 'Ergebnis',
  description: 'Beschreibung',
}

export const DOCUMENT_FIELD_NAMES: Record<DocumentChange['field'], string> = {
  title: 'Titel',
  version: 'Version',
  status: 'Status des Dokuments',
}

/** A change of a task as a sentence a reader without the data format understands. */
export function describeTaskChange(change: TaskChange, roleNames: Readonly<Record<string, string>>): string {
  const role = (id: string | null) => (id === null ? 'niemand' : (roleNames[id] ?? id))
  switch (change.kind) {
    case 'assignment':
      return `${role(change.roleId)} ${NOW_PHRASES[change.after]} (vorher: ${describeValue(change.before)})`
    case 'decision':
      return `Entscheidet jetzt: ${role(change.after)} (vorher: ${role(change.before)})`
    case 'status':
      return `Status: ${change.before} → ${change.after}`
    case 'moved':
      return `Verschoben von „${change.before.number} ${change.before.title}“ nach „${change.after.number} ${change.after.title}“`
    case 'text':
      if (!change.before) return `${FIELD_NAMES[change.field]} ergänzt: „${change.after}“`
      if (!change.after) return `${FIELD_NAMES[change.field]} entfernt (vorher: „${change.before}“)`
      return `${FIELD_NAMES[change.field]}: „${change.before}“ → „${change.after}“`
  }
}

/** A change of the document data, e.g. "Version: „1.0“ → „1.1“". */
export function describeDocumentChange(change: DocumentChange): string {
  return `${DOCUMENT_FIELD_NAMES[change.field]}: „${change.before}“ → „${change.after}“`
}

/** A change of a role, e.g. "Neue Rolle: Qualitätssicherung (QA)". */
export function describeRoleDiff(diff: RoleDiff): string {
  const label = (role: RaciRole) => `${normalized(role.name) || role.id} (${role.id})`
  if (diff.kind === 'added') return `Neue Rolle: ${label(diff.role)}`
  if (diff.kind === 'removed') return `Rolle entfernt: ${label(diff.role)}`
  const parts: string[] = []
  if (diff.before.id !== diff.after.id) parts.push(`Kürzel ${diff.before.id} → ${diff.after.id}`)
  if (normalized(diff.before.name) !== normalized(diff.after.name)) {
    parts.push(`Name „${normalized(diff.before.name)}“ → „${normalized(diff.after.name)}“`)
  }
  if (normalized(diff.before.description) !== normalized(diff.after.description)) parts.push('Beschreibung geändert')
  return `Rolle ${normalized(diff.after.name) || diff.after.id}: ${parts.join(', ')}`
}

/** A change of a Themenbereich, e.g. "Themenbereich umbenannt: „Inhalte“ → „Texte und Bilder“". */
export function describeSectionDiff(diff: SectionDiff): string {
  if (diff.kind === 'added') return `Neuer Themenbereich: „${diff.section.number} ${diff.section.title}“`
  if (diff.kind === 'removed') return `Themenbereich entfernt: „${diff.section.number} ${diff.section.title}“`
  return `Themenbereich umbenannt: „${diff.before.title}“ → „${diff.after.title}“`
}

/** Who has V, A and E in a (new or deleted) task, e.g. "Verantwortet: Marketing · Führt aus: Redaktion". */
export function describeTaskHolders(task: RaciTask, roleNames: Readonly<Record<string, string>>): string {
  const who = (values: readonly string[]) =>
    Object.entries(task.assignments)
      .filter(([, value]) => values.includes(value))
      .map(([roleId]) => roleNames[roleId] ?? roleId)
      .join(', ') || 'niemand'
  const parts = [`Verantwortet: ${who(['V', 'V/A'])}`, `Führt aus: ${who(['A', 'V/A'])}`]
  if (task.decisionAuthority) parts.push(`Entscheidet: ${roleNames[task.decisionAuthority] ?? task.decisionAuthority}`)
  return parts.join(' · ')
}
