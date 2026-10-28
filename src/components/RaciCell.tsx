import { memo, useEffect, useRef, useState } from 'react'
import type { ComponentProps } from 'react'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'
import { RACI_LABELS } from '@/features/raci/raci.types'
import type { RaciCellValue } from '@/features/raci/raci.types'
import { lazyTriggerHandlers } from './lazy-trigger'
import { shortcutTarget } from './raci-shortcuts'
import type { ShortcutCell } from './raci-shortcuts'
import { CELL_OPTIONS, LETTER_STYLES, LETTER_TEXT_STYLES, cellOptionKey, combinationOf, letterMeaning, lettersOf } from './raci-styles'
import type { CellOption, ResponsibilityLetter } from './raci-styles'

/** One letter (V, A, E, B or I) as a compact badge: V, A, E tinted, B and I pale. */
export function ResponsibilityBadge({ letter, className }: { letter: ResponsibilityLetter; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded px-1 text-[11px] leading-none font-bold',
        LETTER_STYLES[letter],
        className,
      )}
    >
      {letter}
    </span>
  )
}

/** One letter as colored text without a box (phone cells and their legend). */
export function PlainLetter({ letter, className }: { letter: ResponsibilityLetter; className?: string }) {
  return <span className={cn('text-[13px] leading-none font-bold', LETTER_TEXT_STYLES[letter], className)}>{letter}</span>
}

/** Badges of a value with or without E, e.g. "V/A" + E → V, A, E side by side. */
export function ValueBadges({ value, decision = false }: { value: string; decision?: boolean }) {
  return (
    <span className="inline-flex gap-1">
      {lettersOf(value, decision).map((letter) => (
        <ResponsibilityBadge key={letter} letter={letter} />
      ))}
    </span>
  )
}

interface RaciCellProps {
  value: RaciCellValue
  /** Sets the value only (keyboard shortcuts); E stays as it is. */
  onChange: (value: RaciCellValue) => void
  /** Sets value and E in one step (cell menu: a value or a combination such as "V + E"). */
  onSetState: (value: RaciCellValue, decision: boolean) => void
  /** This role has the task's decision authority (E). */
  decision: boolean
  onToggleDecision: () => void
  /** Role that currently has E (to tell that giving E here takes it from that role). */
  decisionHolder: string | null
  /** Accessible name, e.g. "PL für „Aufgabe“". */
  label: string
  /** Heading of the tooltip, e.g. "Projektleitung (PL)". */
  roleLabel?: string
  /** Part of the task table's keyboard navigation (one tab stop, arrow keys; see grid-navigation.ts). */
  inGrid?: boolean
  /** Badges (default) or plain colored letters (stacked rows on phones, where two badges would not fit). */
  appearance?: 'badges' | 'letters'
  /** Extra classes of the trigger, e.g. a fixed size. */
  className?: string
}

const triggerClass =
  'inline-flex h-8 min-w-[4.25rem] cursor-pointer items-center justify-center gap-1 rounded-md px-1 outline-none transition-[background-color,box-shadow] hover:bg-foreground/[0.05] hover:ring-1 hover:ring-border focus-visible:ring-3 focus-visible:ring-ring/50 data-[state=open]:ring-3 data-[state=open]:ring-ring/40'

/** Keeps a cell reached with the arrow keys clear of the sticky table header and task column. */
const GRID_SCROLL_MARGIN = 'scroll-mt-24 scroll-mb-2 scroll-ml-52 sm:scroll-ml-[24rem]'

/** Registers the cell for keyboard shortcuts while hovered or focused (see `raci-shortcuts`). */
function useShortcutCell(value: RaciCellValue, onChange: (value: RaciCellValue) => void, onToggleDecision: () => void) {
  const latest = useRef({ value, onChange, onToggleDecision })
  useEffect(() => {
    latest.current = { value, onChange, onToggleDecision }
  })
  const elementRef = useRef<HTMLButtonElement>(null)
  const [cell] = useState<ShortcutCell>(() => ({
    get element() {
      return elementRef.current
    },
    value: () => latest.current.value,
    setValue: (next) => latest.current.onChange(next),
    toggleDecision: () => latest.current.onToggleDecision(),
  }))
  useEffect(() => () => shortcutTarget.release(cell), [cell])

  return {
    ref: elementRef,
    onPointerEnter: () => shortcutTarget.hover(cell),
    onPointerLeave: () => shortcutTarget.unhover(cell),
    onFocus: () => shortcutTarget.focus(cell),
    onBlur: () => shortcutTarget.blur(cell),
  }
}

/** Tooltip text (lines; the first one is the heading), read by the table's shared tooltip. */
function tooltipText(heading: string, letters: ResponsibilityLetter[]) {
  const combination = combinationOf(letters)
  return [
    heading,
    ...(combination ? [combination.text] : []),
    ...(letters.length === 0 ? ['Keine Zuordnung'] : []),
    ...letters.map((letter) => `${letter} – ${letterMeaning(letter)}`),
  ].join('\n')
}

function OptionItem({ option }: { option: CellOption }) {
  return (
    <DropdownMenuRadioItem value={option.key}>
      <span className="flex w-[4.5rem] shrink-0">
        {option.value || option.decision ? (
          <ValueBadges value={option.value} decision={option.decision} />
        ) : (
          <span aria-hidden className="w-5 text-center text-muted-foreground">
            –
          </span>
        )}
      </span>
      <span>{option.label}</span>
    </DropdownMenuRadioItem>
  )
}

const OPTIONS_BY_KEY = new Map(
  [...CELL_OPTIONS.single, ...CELL_OPTIONS.combinations, CELL_OPTIONS.none].map((option) => [option.key, option]),
)

/**
 * One cell: the value and – independently – the decision authority (E), each letter as its own
 * badge (V/A + E → V, A, E). The menu offers single values and the combinations with E; the E
 * checkbox adds E to any state (e.g. I + E). The menu is mounted on first use.
 */
export const RaciCell = memo(function RaciCell({
  value,
  onChange,
  onSetState,
  decision,
  onToggleDecision,
  decisionHolder,
  label,
  roleLabel,
  inGrid = false,
  appearance = 'badges',
  className,
}: RaciCellProps) {
  const [active, setActive] = useState(false)
  const shortcutProps = useShortcutCell(value, onChange, onToggleDecision)
  const accessibleName = `${label}: ${value ? `${value} – ${RACI_LABELS[value]}` : RACI_LABELS['']}${
    decision ? ', Entscheidungsbefugnis (E)' : ''
  }`
  const letters = lettersOf(value, decision)

  const trigger = (props: ComponentProps<'button'> = {}) => (
    <button
      type="button"
      aria-label={accessibleName}
      data-tip={tooltipText(roleLabel ?? label, letters)}
      className={cn(triggerClass, inGrid && GRID_SCROLL_MARGIN, className)}
      {...(inGrid && { tabIndex: -1, 'data-grid-cell': 'role' })}
      {...shortcutProps}
      {...props}
    >
      {/* Empty cells stay blank (the hover ring shows they are clickable). */}
      {letters.map((letter) =>
        appearance === 'letters' ? <PlainLetter key={letter} letter={letter} /> : <ResponsibilityBadge key={letter} letter={letter} />,
      )}
    </button>
  )

  if (!active) {
    return trigger({ 'aria-haspopup': 'menu', 'aria-expanded': false, ...lazyTriggerHandlers(() => setActive(true)) })
  }

  return (
    <DropdownMenu defaultOpen>
      <DropdownMenuTrigger asChild>{trigger()}</DropdownMenuTrigger>
      <DropdownMenuContent align="center" className="w-max min-w-80">
        <DropdownMenuRadioGroup
          value={cellOptionKey(value, decision)}
          onValueChange={(key) => {
            const option = OPTIONS_BY_KEY.get(key)
            if (option) onSetState(option.value, option.decision)
          }}
        >
          <DropdownMenuLabel>Zuordnung</DropdownMenuLabel>
          {CELL_OPTIONS.single.map((option) => (
            <OptionItem key={option.key} option={option} />
          ))}
          <OptionItem option={CELL_OPTIONS.none} />
          <DropdownMenuLabel>Kombinationen</DropdownMenuLabel>
          {CELL_OPTIONS.combinations.map((option) => (
            <OptionItem key={option.key} option={option} />
          ))}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuCheckboxItem checked={decision} onCheckedChange={onToggleDecision}>
          <span className="flex w-[4.5rem] shrink-0">
            <ResponsibilityBadge letter="E" />
          </span>
          <span className="flex flex-col">
            <span>Entscheidungsbefugnis</span>
            <span className="text-xs text-muted-foreground">
              {decision
                ? 'Diese Rolle entscheidet'
                : decisionHolder
                  ? `liegt bisher bei ${decisionHolder}`
                  : 'Für eine benannte Entscheidung oder Freigabe'}
            </span>
          </span>
        </DropdownMenuCheckboxItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
})
