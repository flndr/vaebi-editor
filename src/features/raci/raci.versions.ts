import { getStorage } from './raci.storage'

// Earlier versions to compare with: the app remembers the last exports and imports in this
// browser (not in the file). Each entry keeps the complete file text.

export const VERSIONS_KEY = 'raci-editor/versions'
export const MAX_VERSIONS = 10
/** Upper bound for all texts together, so the versions never crowd out the autosave of the matrix. */
const MAX_TOTAL_LENGTH = 2_000_000

export interface SavedVersion {
  id: string
  kind: 'export' | 'import'
  /** ISO 8601. */
  savedAt: string
  fileName: string
  /** Title of the matrix at that time. */
  title: string
  /** The file content (format v2). */
  text: string
}

function isSavedVersion(value: unknown): value is SavedVersion {
  if (typeof value !== 'object' || value === null) return false
  const entry = value as Record<string, unknown>
  return (
    ['id', 'savedAt', 'fileName', 'title', 'text'].every((key) => typeof entry[key] === 'string') &&
    (entry.kind === 'export' || entry.kind === 'import')
  )
}

/** The remembered versions, newest first (an empty list if there are none or they are unreadable). */
export function loadVersions(storage: Storage | null = getStorage()): SavedVersion[] {
  try {
    const parsed: unknown = JSON.parse(storage?.getItem(VERSIONS_KEY) ?? '[]')
    return Array.isArray(parsed) ? parsed.filter(isSavedVersion) : []
  } catch {
    return []
  }
}

/**
 * Remembers an exported or imported version (newest first). The same content as the newest entry
 * replaces it instead of being stored twice. Keeps at most `MAX_VERSIONS`; if the storage is full,
 * the oldest are dropped. Returns the list as stored.
 */
export function rememberVersion(
  entry: Omit<SavedVersion, 'id' | 'savedAt'>,
  now: Date = new Date(),
  storage: Storage | null = getStorage(),
): SavedVersion[] {
  if (!storage) return []
  const previous = loadVersions(storage)
  const fresh: SavedVersion = { id: String(now.getTime()), savedAt: now.toISOString(), ...entry }
  let versions = [fresh, ...(previous[0]?.text === entry.text ? previous.slice(1) : previous)].slice(0, MAX_VERSIONS)
  while (versions.length > 1 && versions.reduce((sum, version) => sum + version.text.length, 0) > MAX_TOTAL_LENGTH) {
    versions = versions.slice(0, -1)
  }
  while (versions.length > 0) {
    try {
      storage.setItem(VERSIONS_KEY, JSON.stringify(versions))
      return versions
    } catch {
      versions = versions.slice(0, -1)
    }
  }
  return []
}

/** "Export vom 21.10.2026, 14:32" */
export function versionLabel(version: SavedVersion): string {
  const date = new Date(version.savedAt)
  const when = Number.isNaN(date.getTime())
    ? version.savedAt
    : `${date.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' })}, ${date.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })}`
  return `${version.kind === 'export' ? 'Export' : 'Import'} vom ${when}`
}
