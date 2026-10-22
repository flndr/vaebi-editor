import { describe, expect, it } from 'vitest'
import { nextCell } from './grid-navigation'
import type { GridRow } from './grid-navigation'

// Two Themenbereiche with two and one tasks; a task row has the task cell and three role cells.
const task: GridRow = { cells: 4, section: false }
const section: GridRow = { cells: 1, section: true }
const rows: GridRow[] = [section, task, task, section, task]

const move = (row: number, col: number, key: string, remembered = col, ctrl = false) =>
  nextCell(rows, { row, col }, key, ctrl, remembered)

describe('nextCell', () => {
  it('moves left and right within a task row and stops at its ends', () => {
    expect(move(1, 1, 'ArrowRight')).toEqual({ position: { row: 1, col: 2 }, rememberedCol: 2 })
    expect(move(1, 1, 'ArrowLeft')).toEqual({ position: { row: 1, col: 0 }, rememberedCol: 0 })
    expect(move(1, 0, 'ArrowLeft')).toBeNull()
    expect(move(1, 3, 'ArrowRight')).toBeNull()
    expect(move(0, 0, 'ArrowRight')).toBeNull() // Themenbereich rows have one cell
  })

  it('moves up and down, stopping on Themenbereich rows and keeping the column', () => {
    expect(move(1, 2, 'ArrowDown')).toEqual({ position: { row: 2, col: 2 }, rememberedCol: 2 })
    expect(move(2, 2, 'ArrowDown')).toEqual({ position: { row: 3, col: 0 }, rememberedCol: 2 })
    expect(move(3, 0, 'ArrowDown', 2)).toEqual({ position: { row: 4, col: 2 }, rememberedCol: 2 })
    expect(move(1, 2, 'ArrowUp')).toEqual({ position: { row: 0, col: 0 }, rememberedCol: 2 })
    expect(move(0, 0, 'ArrowUp')).toBeNull()
    expect(move(4, 1, 'ArrowDown')).toBeNull()
  })

  it('jumps to the ends of the row and, with Ctrl, to the first or last task', () => {
    expect(move(2, 2, 'Home')).toEqual({ position: { row: 2, col: 0 }, rememberedCol: 0 })
    expect(move(2, 1, 'End')).toEqual({ position: { row: 2, col: 3 }, rememberedCol: 3 })
    expect(move(4, 2, 'Home', 2, true)).toEqual({ position: { row: 1, col: 2 }, rememberedCol: 2 })
    expect(move(1, 2, 'End', 2, true)).toEqual({ position: { row: 4, col: 2 }, rememberedCol: 2 })
    expect(move(1, 2, 'Home', 2, true)).toBeNull() // already the first task
  })

  it('jumps between Themenbereiche with Page Up and Page Down', () => {
    expect(move(1, 2, 'PageDown')).toEqual({ position: { row: 3, col: 0 }, rememberedCol: 2 })
    expect(move(3, 0, 'PageDown', 2)).toEqual({ position: { row: 4, col: 2 }, rememberedCol: 2 }) // last row
    expect(move(4, 2, 'PageUp')).toEqual({ position: { row: 3, col: 0 }, rememberedCol: 2 })
    expect(move(3, 0, 'PageUp', 2)).toEqual({ position: { row: 0, col: 0 }, rememberedCol: 2 })
    expect(move(0, 0, 'PageUp')).toBeNull()
  })

  it('ignores other keys', () => {
    expect(move(1, 1, 'Enter')).toBeNull()
    expect(nextCell([], { row: 0, col: 0 }, 'ArrowDown', false, 1)).toBeNull()
  })
})
