import { parseRaciJson } from './raci.io'
import type { RaciDocument } from './raci.types'

export const STORAGE_KEY = 'raci-editor/v1'

export type LoadResult =
  /** `migrated`: the stored data used the earlier letters and was converted (and saved again). */
  | { status: 'ok'; doc: RaciDocument; migrated: boolean }
  | { status: 'empty' }
  | { status: 'invalid'; errors: string[] }
  | { status: 'unavailable' }

export type SaveResult = { ok: true } | { ok: false; message: string }

export const STORAGE_UNAVAILABLE_MESSAGE =
  'Der lokale Browser-Speicher ist nicht verfügbar. Änderungen gehen beim Neuladen verloren – bitte regelmäßig als JSON exportieren.'

/** Returns a working localStorage or `null` (disabled, private mode, sandboxed …). */
export function getStorage(): Storage | null {
  try {
    const storage = window.localStorage
    const probe = '__raci_probe__'
    storage.setItem(probe, probe)
    storage.removeItem(probe)
    return storage
  } catch {
    return null
  }
}

export function loadStoredDocument(storage: Storage | null = getStorage()): LoadResult {
  if (!storage) return { status: 'unavailable' }
  let text: string | null
  try {
    text = storage.getItem(STORAGE_KEY)
  } catch {
    return { status: 'unavailable' }
  }
  if (text === null) return { status: 'empty' }
  const result = parseRaciJson(text)
  if (!result.ok) return { status: 'invalid', errors: result.errors }
  if (result.migrated) {
    // Store the converted data right away, so the old format never comes back.
    storeConverted(storage, JSON.stringify(result.doc))
  }
  return { status: 'ok', doc: result.doc, migrated: result.migrated }
}

function storeConverted(storage: Storage, text: string): void {
  try {
    storage.setItem(STORAGE_KEY, text)
  } catch {
    // Keep the old copy; the next successful save writes the new data.
  }
}

export function saveDocument(doc: RaciDocument, storage: Storage | null = getStorage()): SaveResult {
  if (!storage) return { ok: false, message: STORAGE_UNAVAILABLE_MESSAGE }
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(doc))
    return { ok: true }
  } catch (error) {
    const quota = error instanceof DOMException && error.name === 'QuotaExceededError'
    return {
      ok: false,
      message: quota
        ? 'Der lokale Browser-Speicher ist voll. Bitte die Daten als JSON exportieren.'
        : 'Speichern im Browser fehlgeschlagen. Bitte die Daten als JSON exportieren.',
    }
  }
}

export function clearStoredDocument(storage: Storage | null = getStorage()): void {
  try {
    storage?.removeItem(STORAGE_KEY)
  } catch {
    // Nothing to clear if storage is not accessible.
  }
}
