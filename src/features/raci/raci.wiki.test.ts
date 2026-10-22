import { describe, expect, it } from 'vitest'
import type { DocBlock } from './raci.docs'
import { escapeWiki, toWikiMarkup } from './raci.wiki'

describe('escapeWiki', () => {
  it('keeps ordinary text, also hyphenated words and colons', () => {
    expect(escapeWiki('Website-Relaunch-Team')).toBe('Website-Relaunch-Team')
    expect(escapeWiki('Status: Entwurf – 22.10.2026')).toBe('Status: Entwurf – 22.10.2026')
    expect(escapeWiki('Berät (B), Ausführung (A)')).toBe('Berät (B), Ausführung (A)')
  })

  it('escapes formatting, macros, links and table pipes', () => {
    expect(escapeWiki('*wichtig* und _kursiv_')).toBe('\\*wichtig\\* und \\_kursiv\\_')
    expect(escapeWiki('{info} [Seite] a|b !bild! +u+ ^h^ ~t~')).toBe(
      '\\{info\\} \\[Seite\\] a\\|b \\!bild\\! \\+u\\+ \\^h\\^ \\~t\\~',
    )
    expect(escapeWiki('??Zitat??')).toBe('\\?\\?Zitat\\?\\?')
  })

  it('escapes hyphens only where they could strike text through', () => {
    expect(escapeWiki('ein -durchgestrichener- Text')).toBe('ein \\-durchgestrichener\\- Text')
    expect(escapeWiki('Design- und Entwicklungsteam')).toBe('Design\\- und Entwicklungsteam')
  })

  it('escapes emoticons and markup at the start of a line', () => {
    expect(escapeWiki('Wird informiert (I)')).toBe('Wird informiert \\(I)')
    expect(escapeWiki('erledigt (/) und (on)')).toBe('erledigt \\(/) und \\(on)')
    expect(escapeWiki('Gut :) nicht ;D')).toBe('Gut \\:) nicht \\;D')
    expect(escapeWiki('h1. Kein Titel\n# keine Liste\nbq. kein Zitat')).toBe(
      '\\h1. Kein Titel\n\\# keine Liste\n\\bq. kein Zitat',
    )
  })
})

describe('toWikiMarkup', () => {
  const page: DocBlock[] = [
    { kind: 'info', title: 'Stand | {x}', blocks: [{ kind: 'paragraph', content: [{ kind: 'text', text: 'Version 1' }] }] },
    { kind: 'toc' },
    { kind: 'heading', level: 2, text: 'Legende' },
    {
      kind: 'table',
      header: ['Kürzel', 'Bedeutung'],
      rows: [
        [[{ kind: 'badge', letter: 'V' }], [{ kind: 'text', text: 'Ergebnisverantwortung' }]],
        [[], [{ kind: 'text', text: 'Zeile 1\nZeile 2' }]],
      ],
    },
    { kind: 'heading', level: 3, text: 'Aufgabe' },
    { kind: 'paragraph', content: [{ kind: 'strong', text: 'Ergebnis:' }, { kind: 'text', text: ' Bericht' }] },
    {
      kind: 'table',
      rowHeaders: true,
      rows: [
        [[{ kind: 'badge', letter: 'E' }, { kind: 'text', text: ' Entscheidet' }], [{ kind: 'text', text: '–' }]],
        [[{ kind: 'badge', letter: 'V' }, { kind: 'badge', letter: 'A' }], [{ kind: 'text', text: 'Geschäftsführung (GF)' }]],
      ],
    },
  ]

  it('writes headings, paragraphs, tables and macros', () => {
    expect(toWikiMarkup(page)).toBe(
      [
        '{info:title=Stand x}',
        'Version 1',
        '{info}',
        '',
        '{toc:maxLevel=2}',
        '',
        'h2. Legende',
        '',
        '||Kürzel||Bedeutung||',
        '|{status:colour=Red|title=V}|Ergebnisverantwortung|',
        '| |Zeile 1 \\\\ Zeile 2|',
        '',
        'h3. Aufgabe',
        '',
        '*Ergebnis:* Bericht',
        '',
        '||{status:colour=Green|title=E} Entscheidet|–|',
        '||{status:colour=Red|title=V} {status:colour=Blue|title=A}|Geschäftsführung (GF)|',
        '',
      ].join('\n'),
    )
  })

  it('gives the same text for the same input', () => {
    expect(toWikiMarkup(page)).toBe(toWikiMarkup(structuredClone(page)))
  })
})
