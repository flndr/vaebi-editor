import type { RaciDocument } from './raci.types'

// Task IDs `RACI-<SS>-<NNN>` and section IDs `S<SS>` are given once and never change – not when
// reordering, renaming or moving. The numbers shown to users come from them: "1.2" for
// `RACI-01-002`, "1" for `S01`. They are names, not positions: after reordering they are no
// longer in sequence, deleting leaves gaps, a moved task keeps its number. Only `renumber`
// (an explicit action) gives out new ones in the current order.

const TASK_ID = /^RACI-(\d+)-(\d+)$/
const SECTION_ID = /^S(\d+)$/

/** Section and task number of an ID in the app's scheme, or `null` for other IDs. */
export function parseTaskId(taskId: string): { section: number; task: number } | null {
  const match = TASK_ID.exec(taskId)
  return match ? { section: Number(match[1]), task: Number(match[2]) } : null
}

export function parseSectionId(sectionId: string): number | null {
  const match = SECTION_ID.exec(sectionId)
  return match ? Number(match[1]) : null
}

/** Number shown for a task: "1.2" for `RACI-01-002`; IDs in another scheme are shown as they are. */
export function taskNumber(taskId: string): string {
  const parsed = parseTaskId(taskId)
  return parsed ? `${parsed.section}.${parsed.task}` : taskId
}

/** Number shown for a section: "1" for `S01`; other IDs get their position (`index` + 1). */
export function sectionNumber(sectionId: string, index: number): string {
  return String(parseSectionId(sectionId) ?? index + 1)
}

export const formatSectionId = (section: number) => `S${String(section).padStart(2, '0')}`
export const formatTaskId = (section: number, task: number) =>
  `RACI-${String(section).padStart(2, '0')}-${String(task).padStart(3, '0')}`

// --- Numbers that must not be given out again -------------------------------------------------

interface UsedNumbers {
  section: number
  /** Highest task number per section number. */
  tasks: Map<number, number>
}

function raise(tasks: Map<number, number>, section: number, task: number) {
  if (task > (tasks.get(section) ?? 0)) tasks.set(section, task)
}

/** Highest numbers visible in the IDs of the document. */
function numbersInIds(doc: RaciDocument): UsedNumbers {
  const used: UsedNumbers = { section: 0, tasks: new Map() }
  for (const section of doc.sections) {
    used.section = Math.max(used.section, parseSectionId(section.id) ?? 0)
    for (const task of section.tasks) {
      const parsed = parseTaskId(task.id)
      if (parsed) raise(used.tasks, parsed.section, parsed.task)
    }
  }
  return used
}

/** Highest numbers ever given out: those in the IDs plus those remembered in `numbering`. */
function usedNumbers(doc: RaciDocument): UsedNumbers {
  const used = numbersInIds(doc)
  used.section = Math.max(used.section, doc.numbering?.lastSection ?? 0)
  for (const [section, task] of Object.entries(doc.numbering?.lastTask ?? {})) {
    if (/^\d+$/.test(section)) raise(used.tasks, Number(section), task)
  }
  return used
}

/** Highest task number given out so far for a section number (0 if none). */
export function lastTaskNumber(doc: RaciDocument, section: number): number {
  return usedNumbers(doc).tasks.get(section) ?? 0
}

/** Highest section number given out so far (0 if none). */
export function lastSectionNumber(doc: RaciDocument): number {
  return usedNumbers(doc).section
}

/**
 * Keeps the numbers `before` has given out – in IDs or remembered in `numbering` – from being
 * given out again once `after` no longer shows them (e.g. the highest task of a section was
 * deleted). Only such numbers are written to `numbering`; an entry disappears as soon as an ID
 * shows that number again, so documents without deletions keep their shape. Returns `after`
 * itself when nothing changes.
 */
export function carryNumbering(before: RaciDocument, after: RaciDocument): RaciDocument {
  const needed = usedNumbers(before)
  const own = usedNumbers(after)
  needed.section = Math.max(needed.section, own.section)
  for (const [section, task] of own.tasks) raise(needed.tasks, section, task)

  const visible = numbersInIds(after)
  const lastTask = Object.fromEntries(
    [...needed.tasks]
      .filter(([section, task]) => task > (visible.tasks.get(section) ?? 0))
      .sort(([a], [b]) => a - b)
      .map(([section, task]) => [String(section), task]),
  )
  const numbering = {
    ...(needed.section > visible.section ? { lastSection: needed.section } : {}),
    ...(Object.keys(lastTask).length > 0 ? { lastTask } : {}),
  }

  if (JSON.stringify(numbering) === JSON.stringify(after.numbering ?? {})) return after
  if (Object.keys(numbering).length === 0) {
    const { numbering: _removed, ...rest } = after
    return rest
  }
  return { ...after, numbering }
}

// --- Renumbering ---------------------------------------------------------------------------------

export interface RenumberResult {
  doc: RaciDocument
  /** Old → new ID of each task whose ID changes. */
  taskIds: ReadonlyMap<string, string>
  /** Old → new ID of each section whose ID changes. */
  sectionIds: ReadonlyMap<string, string>
}

/**
 * Gives out new numbers in the current order: Themenbereiche 1, 2, 3 …, their tasks 1.1, 1.2 …
 * (IDs `S01`, `RACI-01-001`, …). Remembered numbers of deleted items are dropped – it is a fresh
 * start. Without any ID to change, the document is returned unchanged.
 */
export function renumber(doc: RaciDocument): RenumberResult {
  const taskIds = new Map<string, string>()
  const sectionIds = new Map<string, string>()
  const sections = doc.sections.map((section, sectionIndex) => {
    const id = formatSectionId(sectionIndex + 1)
    if (id !== section.id) sectionIds.set(section.id, id)
    const tasks = section.tasks.map((task, taskIndex) => {
      const taskId = formatTaskId(sectionIndex + 1, taskIndex + 1)
      if (taskId === task.id) return task
      taskIds.set(task.id, taskId)
      return { ...task, id: taskId }
    })
    return id === section.id && tasks.every((task, index) => task === section.tasks[index])
      ? section
      : { ...section, id, tasks }
  })
  if (taskIds.size === 0 && sectionIds.size === 0) return { doc, taskIds, sectionIds }
  const { numbering: _dropped, ...rest } = doc
  return { doc: { ...rest, sections }, taskIds, sectionIds }
}
