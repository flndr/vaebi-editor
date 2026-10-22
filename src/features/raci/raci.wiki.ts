import type { DocBlock, DocInline } from './raci.docs'
import type { ResponsibilityLetter } from './raci.roles'

// Confluence wiki markup ("Einfügen › Markup › Confluence-Wiki") for the page of raci.docs.ts.

/** Colours of the Confluence status macro per letter (like the badges in the app). */
export const STATUS_COLOURS: Record<ResponsibilityLetter, 'Red' | 'Blue' | 'Green' | 'Grey'> = {
  V: 'Red',
  A: 'Blue',
  E: 'Green',
  B: 'Grey',
  I: 'Grey',
}

/** Confluence emoticons written in parentheses, e.g. "(i)" or "(/)"; matched case-insensitively. */
const EMOTICONS = /\((y|n|i|\/|x|!|\+|-|\?|on|off|\*|\*r|\*g|\*b|\*y|flag|flagoff)\)/gi

/**
 * Text as literal wiki markup: characters that would start formatting, macros, links or
 * emoticons are escaped with a backslash. Hyphens only where they could strike text through
 * ("-text-"), so "Website-Relaunch-Team" stays readable.
 */
export function escapeWiki(value: string): string {
  return value
    .replace(EMOTICONS, (match) => `\\${match}`)
    .replace(/([:;])(?=[()PpDd])/g, '\\$1')
    .replace(/[{}[\]|*_+^~!]/g, '\\$&')
    .replace(/\?\?/g, '\\?\\?')
    .replace(/(^|[\s(])-(?=\S)/g, '$1\\-')
    .replace(/(\S)-(?=$|[\s.,;:!?)])/g, '$1\\-')
    .replace(/^(#|h[1-6]\.|bq\.)/gm, '\\$1')
}

/** Macro parameters cannot be escaped; characters that would end the parameter are left out. */
function macroParam(value: string): string {
  return value.replace(/[|{}=]/g, ' ').replace(/\s+/g, ' ').trim()
}

function inline(parts: readonly DocInline[], inTable: boolean): string {
  const lineBreak = inTable ? ' \\\\ ' : ' \\\\\n'
  return parts
    .map((part) => {
      switch (part.kind) {
        case 'text':
          return escapeWiki(part.text).replace(/\r?\n/g, lineBreak)
        case 'strong':
          return `*${escapeWiki(part.text.trim())}*`
        case 'badge':
          return `{status:colour=${STATUS_COLOURS[part.letter]}|title=${part.letter}}`
      }
    })
    .join('')
}

/** A table cell; badges next to each other get a space between them, empty cells a blank. */
function cell(parts: readonly DocInline[]): string {
  const spaced = parts.flatMap((part, index) =>
    index > 0 && part.kind === 'badge' && parts[index - 1]!.kind === 'badge' ? [{ kind: 'text', text: ' ' } as DocInline, part] : [part],
  )
  const value = inline(spaced, true)
  return value.trim() === '' ? ' ' : value
}

function block(item: DocBlock): string {
  switch (item.kind) {
    case 'heading':
      return `h${item.level}. ${escapeWiki(item.text)}`
    case 'paragraph':
      return inline(item.content, false)
    case 'table': {
      // "||" opens a header cell, "|" a normal one; a row may mix both (label column).
      const rows = item.rows.map((row) =>
        row.map((value, index) => `${item.rowHeaders && index === 0 ? '||' : '|'}${cell(value)}`).join('') + '|',
      )
      return [...(item.header ? [`||${item.header.map((value) => escapeWiki(value)).join('||')}||`] : []), ...rows].join('\n')
    }
    case 'info':
      return [`{info${item.title ? `:title=${macroParam(item.title)}` : ''}}`, blocks(item.blocks), '{info}'].join('\n')
    case 'toc':
      return '{toc:maxLevel=2}'
  }
}

function blocks(items: readonly DocBlock[]): string {
  return items.map(block).join('\n\n')
}

/** The page content as Confluence wiki markup (the page title is set in Confluence itself). */
export function toWikiMarkup(items: readonly DocBlock[]): string {
  return `${blocks(items)}\n`
}
