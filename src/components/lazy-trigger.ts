import type { KeyboardEvent, PointerEvent } from 'react'

// Arrow keys are left to the table's keyboard navigation (see grid-navigation.ts).
const OPEN_KEYS = new Set(['Enter', ' '])

/**
 * Event handlers for a lightweight placeholder button that is swapped for the real
 * Radix Select/DropdownMenu (mounted with `defaultOpen`) on first use. Mounting a Radix
 * root for each of the ~800 cells and menus up front makes the table noticeably slow.
 */
export function lazyTriggerHandlers(activate: () => void) {
  return {
    onPointerDown: (event: PointerEvent) => {
      if (event.button === 0 && !event.ctrlKey) {
        event.preventDefault()
        activate()
      }
    },
    onKeyDown: (event: KeyboardEvent) => {
      if (OPEN_KEYS.has(event.key)) {
        event.preventDefault()
        activate()
      }
    },
    onClick: activate,
  }
}
