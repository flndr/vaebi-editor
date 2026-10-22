import { KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core'
import type { Announcements, Modifier, ScreenReaderInstructions } from '@dnd-kit/core'
import { arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import type { SortingStrategy } from '@dnd-kit/sortable'

/** Pointer (after 3 px, so clicks still work) and keyboard (Space, arrows, Space). */
export function useSortableSensors() {
  return useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 3 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
}

/** Lists are only sorted vertically. */
export const verticalOnly: Modifier = ({ transform }) => ({ ...transform, x: 0 })

/** Other items stay in place while dragging; an insertion line shows the target instead. */
export const keepInPlace: SortingStrategy = () => null

const screenReaderInstructions: ScreenReaderInstructions = {
  draggable:
    'Zum Aufnehmen Leertaste oder Eingabetaste drücken. Mit den Pfeiltasten verschieben, mit Leertaste oder Eingabetaste ablegen, mit Escape abbrechen.',
}

const announcements: Announcements = {
  onDragStart: () => 'Aufgenommen.',
  onDragOver: ({ over }) => (over ? 'Über einer neuen Position.' : 'Außerhalb der Liste.'),
  onDragEnd: ({ over }) => (over ? 'Abgelegt.' : 'Abgelegt, Position unverändert.'),
  onDragCancel: () => 'Verschieben abgebrochen.',
}

/** German texts for screen readers (dnd-kit's defaults are English). */
export const sortableAccessibility = { screenReaderInstructions, announcements }

/** Blue insertion line on the cells of the row a dragged task is over. */
export function dropLineClass(dropLine: 'before' | 'after' | null) {
  if (dropLine === 'before') return 'border-t-2 border-t-blue-500'
  if (dropLine === 'after') return 'border-b-2 border-b-blue-500'
  return undefined
}

/** Sortable ID of a section header row in "Alle Aufgaben" (task IDs never look like this). */
export const headerId = (sectionId: string) => `\u0000section:${sectionId}`
const sectionOfHeader = (id: string) => (id.startsWith('\u0000section:') ? id.slice('\u0000section:'.length) : null)

/**
 * Where a task lands after drag and drop: the order of all visible rows after the move decides the
 * Themenbereich (nearest header above) and the position within it. `null` if the drop is invalid.
 */
export function taskDropTarget(
  rowIds: readonly string[],
  activeId: string,
  overId: string,
  fixedSectionId: string | null,
): { sectionId: string; index: number } | null {
  const order = arrayMove([...rowIds], rowIds.indexOf(activeId), rowIds.indexOf(overId))
  const position = order.indexOf(activeId)
  if (fixedSectionId !== null) return { sectionId: fixedSectionId, index: position }
  let index = 0
  for (let i = position - 1; i >= 0; i--) {
    const sectionId = sectionOfHeader(order[i]!)
    if (sectionId !== null) return { sectionId, index }
    index++
  }
  return null // above the first Themenbereich
}
