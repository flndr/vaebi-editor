import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'

// Keyboard navigation in the task table (roving tabindex): the table is one stop in the tab order,
// the arrow keys move between its cells. Cells are marked with `data-grid-cell` ("task", "role" or
// "section"); rows are the table rows that contain such cells, in display order.

export interface GridRow {
  /** Number of cells in the row. */
  cells: number
  /** A Themenbereich row (one cell spanning the table). */
  section: boolean
}

export interface GridPosition {
  row: number
  col: number
}

export const GRID_KEYS: ReadonlySet<string> = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Home',
  'End',
  'PageUp',
  'PageDown',
])

const clampCol = (row: GridRow, col: number) => Math.min(col, row.cells - 1)

/**
 * The cell a key leads to, or `null` if it stays where it is. `rememberedCol` is the column to
 * return to after passing a Themenbereich row (which has only one cell); it changes with
 * horizontal moves only.
 */
export function nextCell(
  rows: readonly GridRow[],
  current: GridPosition,
  key: string,
  ctrl: boolean,
  rememberedCol: number,
): { position: GridPosition; rememberedCol: number } | null {
  const row = rows[current.row]
  if (!row) return null
  const vertical = (target: number) => {
    const targetRow = rows[target]
    if (!targetRow || target === current.row) return null
    return { position: { row: target, col: clampCol(targetRow, rememberedCol) }, rememberedCol }
  }
  const horizontal = (col: number) =>
    row.section || col === current.col || col < 0 || col >= row.cells
      ? null
      : { position: { row: current.row, col }, rememberedCol: col }
  const taskRows = rows.flatMap((candidate, index) => (candidate.section ? [] : [index]))

  switch (key) {
    case 'ArrowLeft':
      return horizontal(current.col - 1)
    case 'ArrowRight':
      return horizontal(current.col + 1)
    case 'ArrowUp':
      return vertical(current.row - 1)
    case 'ArrowDown':
      return vertical(current.row + 1)
    case 'Home':
      return ctrl ? vertical(taskRows[0] ?? current.row) : horizontal(0)
    case 'End':
      return ctrl ? vertical(taskRows.at(-1) ?? current.row) : horizontal(row.cells - 1)
    case 'PageUp': {
      const previous = rows.findLastIndex((candidate, index) => candidate.section && index < current.row)
      return vertical(previous >= 0 ? previous : 0)
    }
    case 'PageDown': {
      const next = rows.findIndex((candidate, index) => candidate.section && index > current.row)
      return vertical(next >= 0 ? next : rows.length - 1)
    }
    default:
      return null
  }
}

const CELL = '[data-grid-cell]'

function isEditable(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
  )
}

/**
 * Arrow-key navigation inside `containerRef` (the scroll area of the task table). Only one cell
 * is in the tab order at a time; it follows the focus. Escape on a cell calls `onEscape` (closes
 * the details). Works on the DOM directly, so moving around never re-renders a row.
 */
export function useGridNavigation(containerRef: RefObject<HTMLElement | null>, onEscape?: () => void) {
  const escapeRef = useRef(onEscape)
  useEffect(() => {
    escapeRef.current = onEscape
  })
  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    // Role columns start at 1 (column 0 is the task).
    let rememberedCol = 1

    /** The focusable cells per row, in display order (disabled Themenbereich rows are skipped). */
    const gridRows = () =>
      [...container.querySelectorAll('tbody tr')]
        .map((tr) => [...tr.querySelectorAll<HTMLElement>(CELL)].filter((cell) => !cell.matches(':disabled')))
        .filter((cells) => cells.length > 0)

    const locate = (rows: HTMLElement[][], cell: Element): GridPosition | null => {
      for (const [row, cells] of rows.entries()) {
        const col = cells.indexOf(cell as HTMLElement)
        if (col >= 0) return { row, col }
      }
      return null
    }

    /** Exactly one cell has tabindex 0: the focused one, or else the first role cell. */
    const makeTabbable = (cell: HTMLElement) => {
      for (const other of container.querySelectorAll<HTMLElement>(`${CELL}[tabindex="0"]`)) {
        if (other !== cell) other.tabIndex = -1
      }
      cell.tabIndex = 0
    }
    const ensureEntry = () => {
      if (container.querySelector(`${CELL}[tabindex="0"]`)) return
      const first = container.querySelector<HTMLElement>('[data-grid-cell="role"]') ?? container.querySelector<HTMLElement>(CELL)
      if (first) first.tabIndex = 0
    }
    ensureEntry()
    // Rows come and go (filters, folding, new tasks); keep one entry point.
    const observer = new MutationObserver(ensureEntry)
    observer.observe(container, { childList: true, subtree: true })

    const onFocusIn = (event: FocusEvent) => {
      const cell = event.target instanceof Element ? event.target.closest<HTMLElement>(CELL) : null
      if (!cell || !container.contains(cell)) return
      makeTabbable(cell)
      if (cell.dataset.gridCell !== 'section') {
        const position = locate(gridRows(), cell)
        if (position) rememberedCol = position.col
      }
    }

    // Capture phase: arrow keys must not reach the cell's menu trigger (it would open the menu).
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.altKey || event.metaKey || event.isComposing || isEditable(event.target)) return
      const cell = event.target instanceof Element ? event.target.closest<HTMLElement>(CELL) : null
      if (!cell || cell !== event.target || !container.contains(cell)) return
      if (event.key === 'Escape') {
        escapeRef.current?.()
        return
      }
      if (!GRID_KEYS.has(event.key)) return
      if (event.ctrlKey && event.key !== 'Home' && event.key !== 'End') return
      // On a Themenbereich row, ← and → fold and unfold (handled by the row itself).
      if (cell.dataset.gridCell === 'section' && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) return

      event.preventDefault()
      event.stopPropagation()
      const rows = gridRows()
      const current = locate(rows, cell)
      if (!current) return
      const next = nextCell(
        rows.map((cells) => ({ cells: cells.length, section: cells[0]!.dataset.gridCell === 'section' })),
        current,
        event.key,
        event.ctrlKey,
        rememberedCol,
      )
      if (!next) return
      rememberedCol = next.rememberedCol
      const target = rows[next.position.row]![next.position.col]!
      target.focus({ preventScroll: true })
      target.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
    }

    container.addEventListener('focusin', onFocusIn)
    container.addEventListener('keydown', onKeyDown, true)
    return () => {
      observer.disconnect()
      container.removeEventListener('focusin', onFocusIn)
      container.removeEventListener('keydown', onKeyDown, true)
    }
  }, [containerRef])
}
