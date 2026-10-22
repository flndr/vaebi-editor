import { useEffect } from 'react'
import type { RaciCellValue } from '@/features/raci/raci.types'

/** A RACI cell that receives keyboard shortcuts while it is hovered or focused. */
export interface ShortcutCell {
  readonly element: HTMLElement | null
  value: () => RaciCellValue
  setValue: (value: RaciCellValue) => void
  /** Gives the cell's role the decision authority (E) or removes it. */
  toggleDecision: () => void
}

const KEY_VALUES: Record<string, RaciCellValue> = {
  v: 'V',
  a: 'A',
  b: 'B',
  i: 'I',
  '-': '',
  backspace: '',
  delete: '',
}

/** "v" and "a" typed within this time on the same cell give V/A. */
const COMBO_MS = 800

/**
 * Value for a pressed key: v/a/b/i set the value; "-", Backspace and Delete clear it (E toggles
 * the decision authority and is handled separately).
 * `previousKey` is the key typed just before on the same cell ("v" then "a", or "a" then "v" → V/A).
 */
export function valueForKey(key: string, previousKey?: string): RaciCellValue | undefined {
  const pressed = key.toLowerCase()
  if ((pressed === 'v' && previousKey === 'a') || (pressed === 'a' && previousKey === 'v')) return 'V/A'
  return KEY_VALUES[pressed]
}

let hovered: ShortcutCell | null = null
let focused: ShortcutCell | null = null
/** The cell the shortcuts apply to: the one last entered with the mouse or focused. */
let target: ShortcutCell | null = null
let lastKey: { cell: ShortcutCell; key: string; time: number } | null = null

export const shortcutTarget = {
  hover(cell: ShortcutCell) {
    hovered = cell
    target = cell
  },
  unhover(cell: ShortcutCell) {
    if (hovered === cell) hovered = null
    if (target === cell) target = focused
  },
  focus(cell: ShortcutCell) {
    focused = cell
    target = cell
  },
  blur(cell: ShortcutCell) {
    if (focused === cell) focused = null
    if (target === cell) target = hovered
  },
  release(cell: ShortcutCell) {
    this.unhover(cell)
    this.blur(cell)
  },
}

function isEditable(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
  )
}

/**
 * Sets a cell from the keyboard: the cell last entered with the mouse or focused (e.g. with the
 * arrow keys), whichever happened last. Ignored while typing in a text field or when focus is in a
 * dialog, menu or open dropdown that does not contain the cell.
 */
export function useRaciCellShortcuts() {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return
      const cell = target
      if (!cell?.element || isEditable(event.target)) return
      const container =
        event.target instanceof Element
          ? event.target.closest('[role=dialog],[role=alertdialog],[role=listbox],[role=menu]')
          : null
      if (container && !container.contains(cell.element)) return

      const key = event.key.toLowerCase()
      if (key === 'e') {
        // Decision authority (E) is independent of the RACI value.
        event.preventDefault()
        event.stopPropagation()
        lastKey = null
        cell.toggleDecision()
        return
      }
      const previous =
        lastKey && lastKey.cell === cell && event.timeStamp - lastKey.time < COMBO_MS ? lastKey.key : undefined
      const value = valueForKey(key, previous)
      if (value === undefined) return

      // Handled here (capture phase) so the dropdown's own type-ahead does not also react.
      event.preventDefault()
      event.stopPropagation()
      lastKey = value !== 'V/A' && (key === 'v' || key === 'a') ? { cell, key, time: event.timeStamp } : null
      if (value !== cell.value()) cell.setValue(value)
    }
    document.addEventListener('keydown', onKeyDown, true)
    return () => document.removeEventListener('keydown', onKeyDown, true)
  }, [])
}
