import { describe, expect, it } from 'vitest'
import { headerId, taskDropTarget } from './sortable'

// "Alle Aufgaben": [S01 header, a, b, S02 header, c]
const rows = [headerId('S01'), 'a', 'b', headerId('S02'), 'c']

describe('taskDropTarget', () => {
  it('reorders within a section', () => {
    expect(taskDropTarget(rows, 'a', 'b', null)).toEqual({ sectionId: 'S01', index: 1 })
  })

  it('moves a task down into the next section (onto its header = first position)', () => {
    expect(taskDropTarget(rows, 'a', headerId('S02'), null)).toEqual({ sectionId: 'S02', index: 0 })
    expect(taskDropTarget(rows, 'b', 'c', null)).toEqual({ sectionId: 'S02', index: 1 })
  })

  it('moves a task up onto a header = last position of the previous section', () => {
    expect(taskDropTarget(rows, 'c', headerId('S02'), null)).toEqual({ sectionId: 'S01', index: 2 })
  })

  it('rejects a drop above the first section', () => {
    expect(taskDropTarget(rows, 'a', headerId('S01'), null)).toBeNull()
  })

  it('uses the fixed section in a single-section view', () => {
    expect(taskDropTarget(['a', 'b', 'c'], 'c', 'a', 'S07')).toEqual({ sectionId: 'S07', index: 0 })
  })
})
