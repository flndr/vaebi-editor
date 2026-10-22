import { useMemo, useRef, useState } from 'react'
import { createEmptyDocument } from '@/features/raci/raci.empty'
import { renumber } from '@/features/raci/raci.numbering'
import type { RenumberResult } from '@/features/raci/raci.numbering'
import * as ops from '@/features/raci/raci.operations'
import type { NewTaskInput, RemovedTask, TaskPatch } from '@/features/raci/raci.operations'
import * as structure from '@/features/raci/raci.structure'
import type { DocumentMeta, RoleInput, SectionInput, StatusRow } from '@/features/raci/raci.structure'
import {
  STORAGE_UNAVAILABLE_MESSAGE,
  loadStoredDocument,
  saveDocument,
} from '@/features/raci/raci.storage'
import type { RaciCellValue, RaciDocument, RaciSection, RaciTask } from '@/features/raci/raci.types'

export type SaveState = { status: 'saved' } | { status: 'error'; message: string }

export type LoadNotice = 'invalid-storage' | 'migrated' | null

interface InitialState {
  doc: RaciDocument
  saveState: SaveState
  notice: LoadNotice
}

function loadInitialState(): InitialState {
  const stored = loadStoredDocument()
  switch (stored.status) {
    case 'ok':
      return { doc: stored.doc, saveState: { status: 'saved' }, notice: stored.migrated ? 'migrated' : null }
    case 'empty':
      return { doc: createEmptyDocument(), saveState: { status: 'saved' }, notice: null }
    case 'invalid':
      // Invalid data stays in storage until the first change overwrites it.
      return { doc: createEmptyDocument(), saveState: { status: 'saved' }, notice: 'invalid-storage' }
    case 'unavailable':
      return {
        doc: createEmptyDocument(),
        saveState: { status: 'error', message: STORAGE_UNAVAILABLE_MESSAGE },
        notice: null,
      }
  }
}

export interface RaciEditorActions {
  getDocument: () => RaciDocument
  addTask: (input: NewTaskInput) => RaciTask | undefined
  updateTask: (taskId: string, patch: TaskPatch) => void
  setAssignment: (taskId: string, roleId: string, value: RaciCellValue) => void
  /** Decision authority (E): give it to a role (taking it from another) or remove it with `null`. */
  setDecisionAuthority: (taskId: string, roleId: string | null) => void
  toggleDecisionAuthority: (taskId: string, roleId: string) => void
  /** Sets value and decision authority of a cell in one step (e.g. "V + E" from the cell menu). */
  setCellState: (taskId: string, roleId: string, value: RaciCellValue, decision: boolean) => void
  moveTask: (taskId: string, sectionId: string) => void
  /** Places a task at a position in a section (drag and drop). */
  placeTask: (taskId: string, sectionId: string, index: number) => void
  duplicateTask: (taskId: string) => RaciTask | undefined
  deleteTask: (taskId: string) => RemovedTask | undefined
  /** Restores the most recently deleted task, if it is still pending. */
  undoDelete: () => RaciTask | undefined
  replaceDocument: (doc: RaciDocument) => void
  /** Replaces the matrix with a new, empty one. */
  newDocument: () => void

  addRole: (input: RoleInput) => boolean
  updateRole: (roleId: string, input: RoleInput) => boolean
  moveRole: (roleId: string, delta: -1 | 1) => void
  deleteRole: (roleId: string) => boolean
  addSection: (input: SectionInput) => RaciSection | undefined
  updateSection: (sectionId: string, input: SectionInput) => boolean
  moveSection: (sectionId: string, delta: -1 | 1) => void
  placeSection: (sectionId: string, index: number) => void
  deleteSection: (sectionId: string, options: { moveTasksTo?: string }) => boolean
  updateMeta: (meta: DocumentMeta) => void
  updateStatuses: (rows: readonly StatusRow[], defaultStatus: string) => void
  /**
   * Gives out new numbers (IDs) in the current order; `undefined` if they already follow it.
   * Can be undone with `undoStructuralChange`.
   */
  renumber: () => RenumberResult | undefined
  /**
   * Undoes the last deletion of a role or Themenbereich, or the last renumbering, as long as
   * nothing else changed since. Returns `false` if that is no longer possible.
   */
  undoStructuralChange: () => boolean
}

/**
 * Holds the RACI document and saves every change to localStorage immediately
 * (the document is ~64 KB, serialising it takes well under a millisecond).
 * The actions object is stable, so memoized rows can receive its functions directly.
 */
export function useRaciEditor() {
  const [initial] = useState(loadInitialState)
  const [doc, setDoc] = useState(initial.doc)
  const [saveState, setSaveState] = useState(initial.saveState)
  const docRef = useRef(doc)
  const lastDeletedRef = useRef<RemovedTask | null>(null)
  const structuralUndoRef = useRef<{ before: RaciDocument; after: RaciDocument } | null>(null)

  const actions = useMemo<RaciEditorActions>(() => {
    const commit = (next: RaciDocument, force = false) => {
      if (next === docRef.current && !force) return
      docRef.current = next
      setDoc(next)
      const result = saveDocument(next)
      setSaveState(result.ok ? { status: 'saved' } : { status: 'error', message: result.message })
    }
    const reservedIds = () => (lastDeletedRef.current ? [lastDeletedRef.current.task.id] : [])
    /** Commits a structural change; returns whether the document changed. */
    const change = (next: RaciDocument) => {
      if (next === docRef.current) return false
      commit(next)
      return true
    }
    const clearUndo = () => {
      lastDeletedRef.current = null
      structuralUndoRef.current = null
    }
    const changeWithUndo = (next: RaciDocument) => {
      const before = docRef.current
      if (!change(next)) return false
      structuralUndoRef.current = { before, after: next }
      return true
    }

    return {
      getDocument: () => docRef.current,
      addTask: (input) => {
        const result = ops.addTask(docRef.current, input, reservedIds())
        if (result) commit(result.doc)
        return result?.task
      },
      updateTask: (taskId, patch) => commit(ops.updateTask(docRef.current, taskId, patch)),
      setAssignment: (taskId, roleId, value) =>
        commit(ops.setAssignment(docRef.current, taskId, roleId, value)),
      setDecisionAuthority: (taskId, roleId) => commit(ops.setDecisionAuthority(docRef.current, taskId, roleId)),
      toggleDecisionAuthority: (taskId, roleId) =>
        commit(ops.toggleDecisionAuthority(docRef.current, taskId, roleId)),
      setCellState: (taskId, roleId, value, decision) =>
        commit(ops.setCellState(docRef.current, taskId, roleId, value, decision)),
      moveTask: (taskId, sectionId) => commit(ops.moveTask(docRef.current, taskId, sectionId)),
      placeTask: (taskId, sectionId, index) => commit(ops.placeTask(docRef.current, taskId, sectionId, index)),
      duplicateTask: (taskId) => {
        const result = ops.duplicateTask(docRef.current, taskId, reservedIds())
        if (result) commit(result.doc)
        return result?.task
      },
      deleteTask: (taskId) => {
        const result = ops.deleteTask(docRef.current, taskId)
        if (!result) return undefined
        lastDeletedRef.current = result.removed
        commit(result.doc)
        return result.removed
      },
      undoDelete: () => {
        const removed = lastDeletedRef.current
        if (!removed) return undefined
        lastDeletedRef.current = null
        const next = ops.restoreTask(docRef.current, removed)
        if (next === docRef.current) return undefined
        commit(next)
        return removed.task
      },
      replaceDocument: (next) => {
        clearUndo()
        commit(next, true)
      },
      newDocument: () => {
        clearUndo()
        commit(createEmptyDocument(), true)
      },

      addRole: (input) => change(structure.addRole(docRef.current, input)),
      updateRole: (roleId, input) => change(structure.updateRole(docRef.current, roleId, input)),
      moveRole: (roleId, delta) => commit(structure.moveRole(docRef.current, roleId, delta)),
      deleteRole: (roleId) => changeWithUndo(structure.deleteRole(docRef.current, roleId)),
      addSection: (input) => {
        const result = structure.addSection(docRef.current, input)
        if (result) commit(result.doc)
        return result?.section
      },
      updateSection: (sectionId, input) => change(structure.updateSection(docRef.current, sectionId, input)),
      moveSection: (sectionId, delta) => commit(structure.moveSection(docRef.current, sectionId, delta)),
      placeSection: (sectionId, index) => commit(structure.placeSection(docRef.current, sectionId, index)),
      deleteSection: (sectionId, options) =>
        changeWithUndo(structure.deleteSection(docRef.current, sectionId, options)),
      updateMeta: (meta) => commit(structure.updateDocumentMeta(docRef.current, meta)),
      updateStatuses: (rows, defaultStatus) =>
        commit(structure.updateTaskStatuses(docRef.current, rows, defaultStatus)),
      renumber: () => {
        const result = renumber(docRef.current)
        if (result.doc === docRef.current) return undefined
        // A deleted task can no longer be restored: its ID may now belong to another task.
        lastDeletedRef.current = null
        changeWithUndo(result.doc)
        return result
      },
      undoStructuralChange: () => {
        const snapshot = structuralUndoRef.current
        structuralUndoRef.current = null
        if (!snapshot || docRef.current !== snapshot.after) return false
        commit(snapshot.before)
        return true
      },
    }
  }, [])

  return { doc, saveState, loadNotice: initial.notice, actions }
}
