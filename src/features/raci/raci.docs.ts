import { APP_NAME } from '@/lib/app-name'
import { ASSIGNMENT_RULES, LETTER_TEXTS } from './raci.letters'
import { sectionNumber, taskNumber } from './raci.numbering'
import { holdersOf, roleLetters, roleTasksByLetter } from './raci.roles'
import type { ResponsibilityLetter } from './raci.roles'
import type { RaciDocument, RaciRole, RaciSection, RaciTask } from './raci.types'

// A small document model for the Confluence export: the page is built once and then either
// rendered as a preview (React) or written as Confluence wiki markup (raci.wiki.ts), so both always
// show the same content.

export type DocInline =
  | { kind: 'text'; text: string }
  | { kind: 'strong'; text: string }
  /** A letter as a colored status badge. */
  | { kind: 'badge'; letter: ResponsibilityLetter }

export type DocBlock =
  | { kind: 'heading'; level: 2 | 3; text: string }
  | { kind: 'paragraph'; content: DocInline[] }
  /**
   * A table; without `header` it has no header row. With `rowHeaders` the first cell of each row
   * is a header cell (label column).
   */
  | { kind: 'table'; header?: string[]; rows: DocInline[][][]; rowHeaders?: boolean }
  | { kind: 'info'; title?: string; blocks: DocBlock[] }
  /** Table of contents of the page. */
  | { kind: 'toc' }

export interface DocPage {
  title: string
  blocks: DocBlock[]
}

/** Which parts the page contains; by default one block per task (the original export). */
export interface DocContent {
  /** The matrix as a table per Themenbereich (tasks as rows, roles as columns). */
  matrix?: boolean
  /** One block per task with the five questions. */
  tasks?: boolean
  /** Per role: a table of its tasks per letter. */
  roles?: boolean
}

export const DEFAULT_DOC_CONTENT: Required<DocContent> = { matrix: false, tasks: true, roles: false }

/** The five questions per task, in the order the business side reads them. */
export const TASK_QUESTIONS: { letter: ResponsibilityLetter; label: string }[] = [
  { letter: 'E', label: 'Entscheidet' },
  { letter: 'V', label: 'Verantwortet' },
  { letter: 'A', label: 'Führt aus' },
  { letter: 'B', label: 'Berät' },
  { letter: 'I', label: 'Wird informiert' },
]

const text = (value: string): DocInline => ({ kind: 'text', text: value })
const strong = (value: string): DocInline => ({ kind: 'strong', text: value })
const badge = (letter: ResponsibilityLetter): DocInline => ({ kind: 'badge', letter })
const tasksLabel = (n: number) => `${n} ${n === 1 ? 'Aufgabe' : 'Aufgaben'}`

/** Title of the Confluence page. */
export function docPageTitle(doc: RaciDocument): string {
  return doc.title.trim() || 'Verantwortungsmatrix'
}

/** A role as readers outside the matrix understand it: "Geschäftsführung (GF)". */
function roleLabel(role: RaciRole): string {
  return role.name.trim() ? `${role.name.trim()} (${role.id})` : role.id
}

function formatDate(date: Date): string {
  return date.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

/** The roles holding the letter in the task, with names; "–" if none. */
function holders(doc: RaciDocument, task: RaciTask, letter: ResponsibilityLetter): DocInline[] {
  const ids = holdersOf(task, doc.roles, letter)
  if (ids.length === 0) return [text('–')]
  const names = ids.map((id) => {
    const role = doc.roles.find((entry) => entry.id === id)
    return role ? roleLabel(role) : id
  })
  return [text(names.join(', '))]
}

/**
 * A task: heading with its number ("1.2 …", as in the app), Ergebnis and Beschreibung if given,
 * then a table with the five questions.
 */
function taskBlocks(doc: RaciDocument, task: RaciTask): DocBlock[] {
  const blocks: DocBlock[] = [{ kind: 'heading', level: 3, text: `${taskNumber(task.id)} ${task.title}` }]
  const details = [
    task.outcome?.trim() && { label: 'Ergebnis:', value: task.outcome.trim() },
    task.description?.trim() && { label: 'Beschreibung:', value: task.description.trim() },
  ].filter((entry): entry is { label: string; value: string } => Boolean(entry))
  for (const { label, value } of details) blocks.push({ kind: 'paragraph', content: [strong(label), text(` ${value}`)] })

  blocks.push({
    kind: 'table',
    rowHeaders: true,
    rows: TASK_QUESTIONS.map(({ letter, label }) => [[badge(letter), text(` ${label}`)], holders(doc, task, letter)]),
  })
  return blocks
}

/** The letters of a role in a task as badges; an empty cell if none. */
function roleCell(task: RaciTask, roleId: string): DocInline[] {
  return roleLetters(task, roleId).map(badge)
}

/** The matrix: under "Matrix" one table per Themenbereich – tasks as rows, roles (Kürzel) as columns. */
function matrixBlocks(doc: RaciDocument, sections: readonly RaciSection[]): DocBlock[] {
  const blocks: DocBlock[] = [{ kind: 'heading', level: 2, text: 'Matrix' }]
  for (const section of sections) {
    blocks.push({ kind: 'heading', level: 3, text: `${sectionHeading(doc, section)}` })
    if (section.tasks.length === 0) {
      blocks.push({ kind: 'paragraph', content: [text('Keine Aufgaben.')] })
      continue
    }
    blocks.push({
      kind: 'table',
      header: ['Aufgabe', ...doc.roles.map((role) => role.id)],
      rows: section.tasks.map((task) => [
        [text(`${taskNumber(task.id)} ${task.title}`)],
        ...doc.roles.map((role) => roleCell(task, role.id)),
      ]),
    })
  }
  return blocks
}

/**
 * Per role: heading with name and Kürzel, its description, then a table with the five questions as
 * rows and the role's tasks (numbers and titles, one per line) in the cell.
 */
function roleBlocks(doc: RaciDocument, sections: readonly RaciSection[]): DocBlock[] {
  const blocks: DocBlock[] = [{ kind: 'heading', level: 2, text: 'Aufgaben je Rolle' }]
  for (const role of doc.roles) {
    blocks.push({ kind: 'heading', level: 3, text: roleLabel(role) })
    if (role.description?.trim()) blocks.push({ kind: 'paragraph', content: [text(role.description.trim())] })
    const byLetter = roleTasksByLetter(sections, role.id)
    blocks.push({
      kind: 'table',
      rowHeaders: true,
      rows: TASK_QUESTIONS.map(({ letter, label }) => [
        [badge(letter), text(` ${label}`)],
        byLetter[letter].length > 0
          ? [text(byLetter[letter].map(({ task }) => `${taskNumber(task.id)} ${task.title}`).join('\n'))]
          : [text('–')],
      ]),
    })
  }
  return blocks
}

/** "1 Planung und Steuerung" – the number of the Themenbereich as in the app. */
function sectionHeading(doc: RaciDocument, section: RaciSection): string {
  const number = sectionNumber(section.id, doc.sections.findIndex((entry) => entry.id === section.id))
  return `${number} ${section.title}`
}

/**
 * The documentation as one Confluence page: status, legend and roles, then – as chosen – the matrix
 * per Themenbereich, every task with who decides, is accountable, executes, advises and is informed,
 * and the tasks per role.
 */
export function buildDocPage(
  doc: RaciDocument,
  sections: readonly RaciSection[],
  now: Date = new Date(),
  content: DocContent = DEFAULT_DOC_CONTENT,
): DocPage {
  const { matrix, tasks, roles } = { ...DEFAULT_DOC_CONTENT, ...content }
  const stand = [
    doc.version.trim() && `Version ${doc.version.trim()}`,
    doc.status.trim(),
    `exportiert am ${formatDate(now)} aus dem ${APP_NAME}.`,
  ]
    .filter(Boolean)
    .join(' · ')
  const scope =
    sections.length === doc.sections.length
      ? []
      : [text(` Umfang: ${sections.length === 1 ? `Themenbereich „${sections[0]!.title}“` : `${sections.length} Themenbereiche`}.`)]

  const blocks: DocBlock[] = [
    {
      kind: 'info',
      title: 'Stand',
      blocks: [
        { kind: 'paragraph', content: [text(stand), ...scope] },
        { kind: 'paragraph', content: [text(`Änderungen bitte im ${APP_NAME} vornehmen und die Seite neu exportieren.`)] },
      ],
    },
    { kind: 'toc' },
    { kind: 'heading', level: 2, text: 'Legende' },
    {
      kind: 'table',
      header: ['Kürzel', 'Bedeutung', 'Erklärung'],
      rows: LETTER_TEXTS.map(({ letter, label, text: explanation }) => [[badge(letter)], [text(label)], [text(explanation)]]),
    },
    { kind: 'paragraph', content: [strong('Zuordnungsregeln:'), text(` ${ASSIGNMENT_RULES}`)] },
    { kind: 'heading', level: 2, text: 'Rollen' },
    {
      kind: 'table',
      header: ['Rolle', 'Kürzel', 'Beschreibung'],
      rows: doc.roles.map((role) => [
        [text(role.name.trim() || role.id)],
        [text(role.id)],
        role.description?.trim() ? [text(role.description.trim())] : [],
      ]),
    },
  ]

  if (matrix) blocks.push(...matrixBlocks(doc, sections))

  if (tasks) {
    for (const section of sections) {
      blocks.push({ kind: 'heading', level: 2, text: `${sectionHeading(doc, section)} (${tasksLabel(section.tasks.length)})` })
      if (section.tasks.length === 0) blocks.push({ kind: 'paragraph', content: [text('Keine Aufgaben.')] })
      for (const task of section.tasks) blocks.push(...taskBlocks(doc, task))
    }
  }

  if (roles) blocks.push(...roleBlocks(doc, sections))

  return { title: docPageTitle(doc), blocks }
}
