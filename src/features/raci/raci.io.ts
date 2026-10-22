import { migrateToV2 } from './raci.migrate'
import { raciDocumentSchema } from './raci.schema'
import type { RaciDocument } from './raci.types'
import { formatSchemaIssues } from './raci.validation'

/** `migrated`: the data used the earlier letters (A, R, C) and was converted to V, A, B. */
export type ParseResult = { ok: true; doc: RaciDocument; migrated: boolean } | { ok: false; errors: string[] }

export function validateRaciDocument(input: unknown): ParseResult {
  const { data, migrated } = migrateToV2(input)
  const result = raciDocumentSchema.safeParse(data)
  if (!result.success) return { ok: false, errors: formatSchemaIssues(result.error, data) }
  // The schema has no transforms or defaults, so the validated input is returned as is.
  // This keeps the key order of the file and makes an unchanged export byte-identical.
  return { ok: true, doc: data as RaciDocument, migrated }
}

/**
 * Text of an imported file in whatever encoding it was saved with: UTF-8 (with or without byte
 * order mark), UTF-16 (e.g. Windows PowerShell 5 `Out-File`) or – if the bytes are not valid
 * UTF-8 – Windows-1252 ("ANSI", older Windows editors), so umlauts are not silently lost.
 */
export function decodeFileContent(bytes: Uint8Array): string {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes)
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder('utf-16be').decode(bytes)
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return new TextDecoder('windows-1252').decode(bytes)
  }
}

export function parseRaciJson(text: string): ParseResult {
  // Files saved by some Windows tools start with a byte order mark, which JSON.parse rejects.
  const content = text.replace(/^\uFEFF/, '')
  if (content.trim() === '') return { ok: false, errors: ['Die Datei ist leer.'] }
  let data: unknown
  try {
    data = JSON.parse(content)
  } catch (error) {
    const detail = error instanceof Error ? ` (${error.message})` : ''
    return { ok: false, errors: [`Die Datei enthält kein gültiges JSON${detail}.`] }
  }
  return validateRaciDocument(data)
}

export function serializeDocument(doc: RaciDocument): string {
  return `${JSON.stringify(doc, null, 2)}\n`
}

const UMLAUTS: Record<string, string> = { ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss' }

/** File-name friendly form of a title: "Website-Relaunch: Planung" → "website-relaunch-planung". */
export function slugify(text: string, maxLength = 60): string {
  return text
    .toLocaleLowerCase('de')
    .replace(/[äöüß]/g, (char) => UMLAUTS[char] ?? char)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, maxLength)
    .replace(/^-+|-+$/g, '')
}

/** `<title-slug>-YYYY-MM-DD.json`, e.g. `neue-verantwortungsmatrix-2026-10-21.json`. */
export function exportFileName(title: string, date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
  return `${slugify(title) || 'verantwortungsmatrix'}-${day}.json`
}

export function downloadJson(fileName: string, content: string): void {
  const url = URL.createObjectURL(new Blob([content], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.append(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
