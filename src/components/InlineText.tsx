import { useRef, useState } from 'react'
import type { KeyboardEvent, Ref } from 'react'
import { cn } from '@/lib/utils'

interface InlineTextProps {
  value: string
  onCommit: (value: string) => void
  /** Accessible name of the field. */
  label: string
  placeholder?: string
  /** Shift+Enter inserts a line break; otherwise the text stays on one line. */
  multiline?: boolean
  /** Empty input is not saved; the previous value comes back. */
  required?: boolean
  /** Text styles shared by the field and its sizing copy (font size, line height, color). */
  className?: string
  /** Extra classes for the field only, e.g. for the placeholder. */
  fieldClassName?: string
  /** One line with "…" while not editing (compact rows); the full text shows when editing. */
  clamp?: boolean
  /** Called after Enter or Escape ended the editing (e.g. to put the focus back into the table). */
  onDone?: () => void
  /** Tab order of the field; the task table keeps it out (-1) and enters it with F2. */
  tabIndex?: number
  ref?: Ref<HTMLTextAreaElement>
}

/**
 * Text that is edited in place, without a visible input field: a click places the caret, Enter
 * saves, Shift+Enter adds a line (multiline only), Escape discards, clicking elsewhere saves.
 */
export function InlineText({
  value,
  onCommit,
  label,
  placeholder,
  multiline = false,
  required = false,
  className,
  fieldClassName,
  clamp = false,
  onDone,
  tabIndex,
  ref,
}: InlineTextProps) {
  const [draft, setDraft] = useState(value)
  const [editing, setEditing] = useState(false)
  const cancelled = useRef(false)
  // Follow changes made elsewhere (details panel, import) while not editing.
  if (!editing && draft !== value) setDraft(value)

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !(multiline && event.shiftKey)) {
      event.preventDefault()
      event.currentTarget.blur()
      onDone?.()
    } else if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      cancelled.current = true
      event.currentTarget.blur()
      onDone?.()
    }
  }

  const handleBlur = () => {
    setEditing(false)
    const next = multiline ? draft.replace(/\s+$/, '') : draft.trim()
    if (cancelled.current || (required && !next)) setDraft(value)
    else if (next !== value) onCommit(next)
    cancelled.current = false
  }

  // An invisible copy of the text sizes the grid cell, so the field grows like plain text (also when
  // the column width or the font changes) without measuring in JavaScript. When clamped, a visible
  // one-line copy (cut with "…") takes its place and the transparent field above it takes the clicks.
  const shared = cn('col-start-1 row-start-1 m-0 rounded-sm border-0 p-0 whitespace-pre-wrap break-words', className)
  const clamped = clamp && !editing
  return (
    <div className="grid w-full grid-cols-[minmax(0,1fr)]">
      {clamped ? (
        <span aria-hidden className={cn('col-start-1 row-start-1 m-0 min-w-0 truncate p-0', className)}>
          {draft || placeholder}
        </span>
      ) : (
        <span aria-hidden className={cn(shared, 'invisible')}>
          {(draft || placeholder || ' ') + ' '}
        </span>
      )}
      <textarea
        ref={ref}
        rows={1}
        tabIndex={tabIndex}
        value={draft}
        aria-label={label}
        placeholder={placeholder}
        spellCheck={editing}
        // Editing must not select the row (that opens the details panel).
        onClick={(event) => event.stopPropagation()}
        onFocus={() => setEditing(true)}
        onChange={(event) => setDraft(multiline ? event.target.value : event.target.value.replace(/\n/g, ' '))}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        className={cn(
          shared,
          'cursor-text resize-none overflow-hidden bg-transparent outline-none transition-colors',
          'hover:bg-foreground/[0.04] focus:bg-foreground/[0.06]',
          'placeholder:text-muted-foreground/50 placeholder:italic',
          clamped && 'text-transparent placeholder:text-transparent',
          fieldClassName,
        )}
      />
    </div>
  )
}
