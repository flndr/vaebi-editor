import { describe, expect, it } from 'vitest'
import { ANCHOR_TASK, SAMPLE } from '@/test/fixtures'
import { buildDocPage, docPageTitle } from './raci.docs'
import type { DocBlock } from './raci.docs'
import { setDecisionAuthority, updateTask } from './raci.operations'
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
