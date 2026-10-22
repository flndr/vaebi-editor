import { useEffect } from 'react'
import type { RefObject } from 'react'

const DELAY_MS = 300
const GAP = 8

// Same look as the shadcn tooltip.
const TOOLTIP_CLASS =
  'pointer-events-none fixed z-50 max-w-72 rounded-md bg-foreground px-3 py-1.5 text-xs text-background shadow-md animate-in fade-in-0 zoom-in-95'

/**
 * One tooltip for all cells inside `containerRef`: elements with a `data-tip` attribute (lines
 * separated by "\n", the first one bold) show it on hover or keyboard focus. A Radix tooltip per
 * cell would slow down mounting the table, so this works with event delegation and plain DOM.
 */
export function useCellTooltip(containerRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const tooltip = document.createElement('div')
    tooltip.setAttribute('role', 'tooltip')
    tooltip.className = TOOLTIP_CLASS
    tooltip.hidden = true
    document.body.append(tooltip)

    let current: HTMLElement | null = null
    let timer: number | undefined

    const hide = () => {
      window.clearTimeout(timer)
      current = null
      tooltip.hidden = true
    }
    const render = (target: HTMLElement) => {
      if (current !== target || !target.isConnected || target.getAttribute('aria-expanded') === 'true') return
      const [title = '', ...lines] = (target.dataset.tip ?? '').split('\n')
      const heading = document.createElement('p')
      heading.className = 'font-semibold'
      heading.textContent = title
      tooltip.replaceChildren(
        heading,
        ...lines.map((line) => {
          const element = document.createElement('p')
          element.textContent = line
          return element
        }),
      )
      tooltip.hidden = false
      const rect = target.getBoundingClientRect()
      const width = tooltip.offsetWidth
      const height = tooltip.offsetHeight
      const left = Math.min(Math.max(GAP, rect.left + rect.width / 2 - width / 2), window.innerWidth - width - GAP)
      const above = rect.top - height - GAP
      tooltip.style.left = `${left}px`
      tooltip.style.top = `${above >= GAP ? above : rect.bottom + GAP}px`
    }
    const show = (target: HTMLElement, delay: number) => {
      window.clearTimeout(timer)
      tooltip.hidden = true
      current = target
      timer = window.setTimeout(() => render(target), delay)
    }
    const tipTarget = (node: EventTarget | null) =>
      node instanceof Element ? node.closest<HTMLElement>('[data-tip]') : null

    const onPointerOver = (event: PointerEvent) => {
      const target = tipTarget(event.target)
      if (target && target !== current) show(target, DELAY_MS)
    }
    const onPointerOut = (event: PointerEvent) => {
      if (tipTarget(event.relatedTarget) !== current) hide()
    }
    const onFocusIn = (event: FocusEvent) => {
      const target = tipTarget(event.target)
      if (target?.matches(':focus-visible')) show(target, 0)
    }

    container.addEventListener('pointerover', onPointerOver)
    container.addEventListener('pointerout', onPointerOut)
    container.addEventListener('pointerdown', hide)
    container.addEventListener('focusin', onFocusIn)
    container.addEventListener('focusout', hide)
    container.addEventListener('scroll', hide, { passive: true })
    // Shortcut keys change the cell; the tooltip would show the old value.
    document.addEventListener('keydown', hide, true)
    return () => {
      hide()
      tooltip.remove()
      container.removeEventListener('pointerover', onPointerOver)
      container.removeEventListener('pointerout', onPointerOut)
      container.removeEventListener('pointerdown', hide)
      container.removeEventListener('focusin', onFocusIn)
      container.removeEventListener('focusout', hide)
      container.removeEventListener('scroll', hide)
      document.removeEventListener('keydown', hide, true)
    }
  }, [containerRef])
}
