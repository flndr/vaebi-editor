import { describe, expect, it } from 'vitest'
import { ANCHOR_TASK, SAMPLE } from '@/test/fixtures'
import { buildDocPage, docPageTitle } from './raci.docs'
import type { DocBlock } from './raci.docs'
import { setDecisionAuthority, updateTask } from './raci.operations'
import { roleTasksByLetter } from './raci.roles'
import { toWikiMarkup } from './raci.wiki'

const doc = SAMPLE
const ANCHOR = `1.1 ${ANCHOR_TASK}`
const NOW = new Date(2026, 9, 22)

const headings = (blocks: readonly DocBlock[], level: 2 | 3) =>
  blocks.filter((block) => block.kind === 'heading' && block.level === level).map((block) => (block as { text: string }).text)

/** The table right after a task heading, as plain text rows. */
function taskTable(blocks: readonly DocBlock[], title: string): string[] {
  const start = blocks.findIndex((block) => block.kind === 'heading' && block.level === 3 && block.text === title)
  const table = blocks.slice(start).find((block) => block.kind === 'table')
  if (!table || table.kind !== 'table') throw new Error(`no table for ${title}`)
  return table.rows.map((row) =>
    row.map((cell) => cell.map((part) => (part.kind === 'badge' ? `[${part.letter}]` : part.text)).join('')).join(' | '),
  )
}

describe('documentation page', () => {
  const page = buildDocPage(doc, doc.sections, NOW)

  it('starts with status, contents, legend and roles', () => {
    expect(page.title).toBe(docPageTitle(doc))
    expect(page.title).toBe('Website-Relaunch Musterfirma')
    expect(page.blocks.slice(0, 2).map((block) => block.kind)).toEqual(['info', 'toc'])
    expect(headings(page.blocks, 2).slice(0, 2)).toEqual(['Legende', 'Rollen'])
    const markup = toWikiMarkup(page.blocks)
    expect(markup).toContain('exportiert am 22.10.2026 aus dem VAEBI-Editor.')
    expect(markup).toContain('|{status:colour=Red|title=V}|Ergebnisverantwortung|')
    expect(markup).toContain('*Zuordnungsregeln:* Je Aufgabe genau eine Rolle mit V')
    expect(markup).toContain('|Geschäftsführung|GF|')
  })

  it('lists every task under its Themenbereich, with the numbers of the app', () => {
    expect(headings(page.blocks, 2).slice(2)).toEqual(
      doc.sections.map((section, index) => `${index + 1} ${section.title} (${section.tasks.length} Aufgaben)`),
    )
    expect(headings(page.blocks, 3)).toHaveLength(doc.sections.flatMap((section) => section.tasks).length)
    expect(headings(page.blocks, 3).slice(0, 2)).toEqual([ANCHOR, '1.2 Budget und Zeitplan freigeben'])
  })

  it('shows per task who decides, is accountable, executes, advises and is informed', () => {
    // RACI-01-001: GF = V, PL = A, MK/DSB = B, RED/UX/DEV = I, nobody with E.
    expect(taskTable(page.blocks, ANCHOR)).toEqual([
      '[E] Entscheidet | –',
      '[V] Verantwortet | Geschäftsführung (GF)',
      '[A] Führt aus | Projektleitung (PL)',
      '[B] Berät | Marketing (MK), Datenschutz (DSB)',
      '[I] Wird informiert | Redaktion (RED), Design (UX), Entwicklung (DEV)',
    ])
    expect(toWikiMarkup(page.blocks)).toContain(
      `h3. ${ANCHOR}\n\n||{status:colour=Green|title=E} Entscheidet|–|\n||{status:colour=Red|title=V} Verantwortet|Geschäftsführung (GF)|`,
    )
  })

  it('names the role with E and shows Ergebnis and Beschreibung of a task', () => {
    let next = setDecisionAuthority(doc, 'RACI-01-001', 'DSB')
    next = updateTask(next, 'RACI-01-001', { outcome: 'Ziele sind vereinbart', description: 'Mit allen Rollen abstimmen' })
    const blocks = buildDocPage(next, next.sections, NOW).blocks
    expect(taskTable(blocks, ANCHOR)[0]).toBe('[E] Entscheidet | Datenschutz (DSB)')
    const markup = toWikiMarkup(blocks)
    expect(markup).toContain('*Ergebnis:* Ziele sind vereinbart\n\n*Beschreibung:* Mit allen Rollen abstimmen')
  })

  it('follows the selected Themenbereich', () => {
    const section = doc.sections[1]!
    const scoped = buildDocPage(doc, [section], NOW)
    expect(headings(scoped.blocks, 2)).toEqual(['Legende', 'Rollen', `2 ${section.title} (${section.tasks.length} Aufgaben)`])
    expect(headings(scoped.blocks, 3)).toHaveLength(section.tasks.length)
    expect(toWikiMarkup(scoped.blocks)).toContain(`Umfang: Themenbereich „${section.title}“.`)
  })

  it('handles an empty matrix', () => {
    const empty = { ...doc, title: '  ', roles: [], sections: [{ id: 'S01', title: 'Leer', tasks: [] }] }
    const blocks = buildDocPage(empty, empty.sections, NOW).blocks
    expect(buildDocPage(empty, empty.sections, NOW).title).toBe('Verantwortungsmatrix')
    expect(toWikiMarkup(blocks)).toContain('h2. 1 Leer (0 Aufgaben)\n\nKeine Aufgaben.')
  })
})

describe('documentation page: matrix and tasks per role', () => {
  const roleIds = doc.roles.map((role) => role.id)
  const matrixTable = (blocks: readonly DocBlock[], sectionTitle: string) => {
    const start = blocks.findIndex((block) => block.kind === 'heading' && block.level === 3 && block.text === sectionTitle)
    const table = blocks.slice(start).find((block) => block.kind === 'table')
    if (!table || table.kind !== 'table') throw new Error(`no matrix table for ${sectionTitle}`)
    return table
  }
  const cellText = (cell: readonly { kind: string; text?: string; letter?: string }[]) =>
    cell.map((part) => (part.kind === 'badge' ? `[${part.letter}]` : part.text)).join('')

  it('is unchanged by default: one block per task, no matrix, no role sections', () => {
    const page = buildDocPage(doc, doc.sections, NOW)
    expect(headings(page.blocks, 2)).not.toContain('Matrix')
    expect(headings(page.blocks, 2)).not.toContain('Aufgaben je Rolle')
    expect(toWikiMarkup(buildDocPage(doc, doc.sections, NOW, { tasks: true }).blocks)).toBe(toWikiMarkup(page.blocks))
  })

  it('adds the matrix as one table per Themenbereich before the task blocks', () => {
    const page = buildDocPage(doc, doc.sections, NOW, { matrix: true, tasks: true })
    const h2 = headings(page.blocks, 2)
    expect(h2.slice(0, 3)).toEqual(['Legende', 'Rollen', 'Matrix'])
    expect(h2.indexOf('Matrix')).toBeLessThan(h2.findIndex((text) => text.endsWith('Aufgaben)')))
    // One table per Themenbereich, roles as columns, tasks as rows with their letters.
    const first = matrixTable(page.blocks, '1 Planung und Steuerung')
    expect(first.header).toEqual(['Aufgabe', ...roleIds])
    expect(first.rows).toHaveLength(doc.sections[0]!.tasks.length)
    expect(first.rows[0]!.map(cellText)).toEqual([ANCHOR, '[V]', '[A]', '[B]', '[I]', '[I]', '[I]', '[B]'])
    const decided = doc.sections[0]!.tasks.find((task) => task.decisionAuthority === 'GF' && task.assignments.GF === 'V')!
    const row = first.rows.find((cells) => cellText(cells[0]!).endsWith(decided.title))!
    expect(cellText(row[1]!)).toBe('[V][E]')
    const markup = toWikiMarkup(page.blocks)
    expect(markup).toContain(`h2. Matrix\n\nh3. 1 Planung und Steuerung\n\n||Aufgabe||${roleIds.join('||')}||\n|${ANCHOR}|{status:colour=Red|title=V}|`)
  })

  it('adds the tasks per role after the task blocks, grouped by the five questions', () => {
    const page = buildDocPage(doc, doc.sections, NOW, { roles: true })
    expect(headings(page.blocks, 2).at(-1)).toBe('Aufgaben je Rolle')
    const start = page.blocks.findIndex((block) => block.kind === 'heading' && block.text === 'Aufgaben je Rolle')
    expect(headings(page.blocks.slice(start), 3)).toEqual(doc.roles.map((role) => `${role.name} (${role.id})`))
    const byLetter = roleTasksByLetter(doc.sections, 'GF')
    const expectedV = byLetter.V.map(({ task }) => `${task.id.replace(/^RACI-0?(\d+)-0*(\d+)$/, '$1.$2')} ${task.title}`).join('\n')
    const rows = taskTable(page.blocks, 'Geschäftsführung (GF)')
    expect(rows[1]).toBe(`[V] Verantwortet | ${expectedV}`)
    expect(rows[0]!.startsWith('[E] Entscheidet | ')).toBe(true)
    // Line breaks inside a table cell become " \\ " in wiki markup.
    expect(toWikiMarkup(page.blocks)).toContain(`||{status:colour=Red|title=V} Verantwortet|${expectedV.replace(/\n/g, ' \\\\ ')}|`)
  })

  it('can leave out the task blocks and follows the selected Themenbereich', () => {
    const section = doc.sections[1]!
    const page = buildDocPage(doc, [section], NOW, { matrix: true, tasks: false, roles: true })
    expect(headings(page.blocks, 2)).toEqual(['Legende', 'Rollen', 'Matrix', 'Aufgaben je Rolle'])
    expect(matrixTable(page.blocks, `2 ${section.title}`).rows).toHaveLength(section.tasks.length)
    // Only tasks of that Themenbereich appear under the roles.
    const rows = taskTable(page.blocks, 'Design (UX)')
    expect(rows.join('\n')).toContain('2.')
    expect(rows.join('\n')).not.toMatch(/\b[13456]\.\d+ /)
  })
})
