import { beforeEach, describe, expect, it } from 'vitest'
import { SAMPLE, SAMPLE_V1_TEXT } from '@/test/fixtures'
import { setAssignment } from './raci.operations'
import { STORAGE_KEY, clearStoredDocument, loadStoredDocument, saveDocument } from './raci.storage'

const throwingStorage = {
  getItem: () => {
    throw new Error('denied')
  },
  setItem: () => {
    throw new DOMException('full', 'QuotaExceededError')
  },
  removeItem: () => {
    throw new Error('denied')
  },
} as unknown as Storage

describe('raci.storage', () => {
  beforeEach(() => localStorage.clear())

  it('reports empty storage', () => {
    expect(loadStoredDocument()).toEqual({ status: 'empty' })
  })

  it('loads a saved document again (page reload)', () => {
    const edited = setAssignment(SAMPLE, 'RACI-01-001', 'RED', 'A')
    expect(saveDocument(edited)).toEqual({ ok: true })
    const loaded = loadStoredDocument()
    expect(loaded).toEqual({ status: 'ok', doc: edited, migrated: false })
  })

  it('converts stored data with the earlier letters, saves it right away and reports it', () => {
    localStorage.setItem(STORAGE_KEY, SAMPLE_V1_TEXT)
    expect(loadStoredDocument()).toEqual({ status: 'ok', doc: SAMPLE, migrated: true })
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!)).toEqual(SAMPLE)
    // Loaded again, the data is already converted.
    expect(loadStoredDocument()).toEqual({ status: 'ok', doc: SAMPLE, migrated: false })
  })

  it('rejects invalid stored data', () => {
    localStorage.setItem(STORAGE_KEY, '{"schema":"raci-matrix/v1"}')
    expect(loadStoredDocument().status).toBe('invalid')
    localStorage.setItem(STORAGE_KEY, 'not json')
    expect(loadStoredDocument().status).toBe('invalid')
  })

  it('clears the stored document', () => {
    saveDocument(SAMPLE)
    clearStoredDocument()
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull()
  })

  it('reports unavailable or failing storage', () => {
    expect(loadStoredDocument(null)).toEqual({ status: 'unavailable' })
    expect(loadStoredDocument(throwingStorage)).toEqual({ status: 'unavailable' })
    expect(saveDocument(SAMPLE, null).ok).toBe(false)
    const failed = saveDocument(SAMPLE, throwingStorage)
    expect(failed.ok === false && failed.message).toMatch(/Speicher ist voll/)
    expect(() => clearStoredDocument(throwingStorage)).not.toThrow()
  })
})
