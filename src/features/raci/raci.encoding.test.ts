import { describe, expect, it } from 'vitest'
import { SAMPLE, SAMPLE_TEXT } from '@/test/fixtures'
import { decodeFileContent, parseRaciJson } from './raci.io'

const SMALL = JSON.stringify({
  schema: 'raci-matrix/v1',
  title: 'Qualitätsprüfung für Größe',
  version: '1',
  status: 'Entwurf',
  roles: [{ id: 'PO', name: 'Product Owner' }],
  sections: [{ id: 'S01', title: 'Übersicht', tasks: [{ id: 'RACI-01-001', title: 'Maße prüfen', assignments: { PO: 'A' }, status: 'Entwurf' }] }],
})

const utf8 = (text: string) => new TextEncoder().encode(text)
const withBom = (bytes: Uint8Array, bom: number[]) => Uint8Array.from([...bom, ...bytes])
const utf16le = (text: string) =>
  withBom(Uint8Array.from([...text].flatMap((char) => [char.charCodeAt(0) & 0xff, char.charCodeAt(0) >> 8])), [0xff, 0xfe])
const utf16be = (text: string) =>
  withBom(Uint8Array.from([...text].flatMap((char) => [char.charCodeAt(0) >> 8, char.charCodeAt(0) & 0xff])), [0xfe, 0xff])
/** Windows-1252 equals Latin-1 for the umlauts used here. */
const ansi = (text: string) => Uint8Array.from([...text].map((char) => char.charCodeAt(0)))

function importBytes(bytes: Uint8Array) {
  const result = parseRaciJson(decodeFileContent(bytes))
  if (!result.ok) throw new Error(result.errors.join('\n'))
  return result.doc
}

describe('importing files saved with different encodings (e.g. on Windows)', () => {
  it('reads UTF-8 with and without byte order mark', () => {
    expect(importBytes(utf8(SMALL)).title).toBe('Qualitätsprüfung für Größe')
    expect(importBytes(withBom(utf8(SMALL), [0xef, 0xbb, 0xbf])).title).toBe('Qualitätsprüfung für Größe')
    // The full sample file (with „“ quotes and dashes) survives unchanged.
    expect(decodeFileContent(utf8(SAMPLE_TEXT))).toBe(SAMPLE_TEXT)
  })

  it('reads UTF-16 as written by Windows PowerShell 5 (Out-File)', () => {
    expect(importBytes(utf16le(SMALL)).sections[0]?.title).toBe('Übersicht')
    expect(importBytes(utf16be(SMALL)).sections[0]?.title).toBe('Übersicht')
    expect(decodeFileContent(utf16le(SAMPLE_TEXT))).toBe(SAMPLE_TEXT)
  })

  it('reads ANSI / Windows-1252 without losing umlauts', () => {
    const doc = importBytes(ansi(SMALL))
    expect(doc.title).toBe('Qualitätsprüfung für Größe')
    expect(doc.sections[0]?.tasks[0]?.title).toBe('Maße prüfen')
    expect(decodeFileContent(Uint8Array.of(0x84, 0x41, 0x93, 0x20, 0x96))).toBe('„A“ –')
  })

  it('accepts Windows line endings (CRLF)', () => {
    expect(importBytes(utf8(SAMPLE_TEXT.replace(/\n/g, '\r\n'))).sections).toHaveLength(SAMPLE.sections.length)
  })
})
