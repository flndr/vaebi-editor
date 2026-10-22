import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'

/**
 * Prints `children`: renders them into a container next to the app (index.css hides everything
 * else while printing), switches to the light theme so dark mode never reaches the paper, opens
 * the browser's print dialog ("Als PDF speichern" is one of its targets) and calls `onDone`
 * afterwards.
 */
export function PrintJob({ children, onDone }: { children: ReactNode; onDone: () => void }) {
  const [container] = useState(() => {
    const element = document.createElement('div')
    element.className = 'print-root'
    return element
  })
  const done = useRef(onDone)
  useEffect(() => {
    done.current = onDone
  })

  useEffect(() => {
    document.body.append(container)
    const html = document.documentElement
    const theme = html.dataset.theme
    html.dataset.theme = 'light'
    const restore = () => {
      if (theme === undefined) delete html.dataset.theme
      else html.dataset.theme = theme
      container.remove()
    }
    const finish = () => {
      restore()
      done.current()
    }
    window.addEventListener('afterprint', finish, { once: true })
    // Let the content render before the dialog opens.
    const timer = window.setTimeout(() => window.print(), 50)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('afterprint', finish)
      restore()
    }
  }, [container])

  return createPortal(children, container)
}
