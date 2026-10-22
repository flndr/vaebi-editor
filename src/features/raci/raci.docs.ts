import { APP_NAME } from '@/lib/app-name'
import { ASSIGNMENT_RULES, LETTER_TEXTS } from './raci.letters'
import { sectionNumber, taskNumber } from './raci.numbering'
import { holdersOf } from './raci.roles'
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

/**
 * The documentation as one Confluence page: status, legend and roles, then every task of the
 * Themenbereiche in scope with who decides, is accountable, executes, advises and is informed.
 */
export function buildDocPage(doc: RaciDocument, sections: readonly RaciSection[], now: Date = new Date()): DocPage {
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

  for (const section of sections) {
    const number = sectionNumber(section.id, doc.sections.findIndex((entry) => entry.id === section.id))
    blocks.push({ kind: 'heading', level: 2, text: `${number} ${section.title} (${tasksLabel(section.tasks.length)})` })
    if (section.tasks.length === 0) blocks.push({ kind: 'paragraph', content: [text('Keine Aufgaben.')] })
    for (const task of section.tasks) blocks.push(...taskBlocks(doc, task))
  }

  return { title: docPageTitle(doc), blocks }
}
