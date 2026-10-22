import { CircleCheckIcon, TriangleAlertIcon, XIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import type { TaskShowFilter } from '@/features/raci/raci.filter'
import type { AccountabilitySummary } from '@/features/raci/raci.validation'
import { cn } from '@/lib/utils'

const RULE = 'Jede Aufgabe hat genau ein V und mindestens ein A'

interface ValidationSummaryProps {
  summary: AccountabilitySummary
  show: TaskShowFilter
  onShowChange: (show: TaskShowFilter) => void
  /** Further filter controls shown after the check (e.g. the status filter). */
  children?: ReactNode
}

/**
 * The assignment check as one small control: "✓ Vollständig", or a chip "⚠ 2 unvollständig" that
 * shows only the incomplete tasks while pressed. The kinds of problems are in the tooltip.
 */
export function ValidationSummary({ summary, show, onShowChange, children }: ValidationSummaryProps) {
  const pressed = show === 'incomplete'
  // Only the kinds that occur, e.g. "1 mit mehreren V, 2 ohne A".
  const details = [
    summary.noV > 0 && `${summary.noV} ohne V`,
    summary.multipleV > 0 && `${summary.multipleV} mit mehreren V`,
    summary.noA > 0 && `${summary.noA} ohne A`,
  ]
    .filter(Boolean)
    .join(', ')

  return (
    <div className="flex flex-wrap items-center gap-1">
      {summary.tasks === 0 && !pressed ? (
        <p
          className="flex items-center gap-1.5 text-sm whitespace-nowrap text-emerald-700 dark:text-emerald-400"
          title={RULE}
          data-testid="validation-summary"
        >
          <CircleCheckIcon className="size-4" aria-hidden />
          Vollständig
          <span className="sr-only">: {RULE}</span>
        </p>
      ) : (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              aria-pressed={pressed}
              onClick={() => onShowChange(pressed ? 'all' : 'incomplete')}
              data-testid="validation-summary"
              className={cn(
                'gap-1.5 px-2.5 text-amber-800 dark:text-amber-300',
                pressed
                  ? 'border-amber-500 bg-amber-200/70 hover:bg-amber-200 dark:border-amber-400 dark:bg-amber-500/30'
                  : 'border-amber-300 bg-amber-50 hover:bg-amber-100 dark:border-amber-500/40 dark:bg-amber-500/10',
              )}
            >
              <TriangleAlertIcon className="text-amber-500" aria-hidden />
              {summary.tasks} unvollständig
              {details && <span className="sr-only">: {details}</span>}
              {/* While filtering, the cross shows that a click shows everything again. */}
              {pressed && <XIcon className="-mr-1 opacity-70" aria-hidden />}
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="max-w-80">
            <div className="flex flex-col">
              <p>{details || 'Keine unvollständigen Aufgaben'}</p>
              <p className="opacity-80">
                {pressed ? 'Klicken zeigt wieder alle Aufgaben.' : `Klicken zeigt nur diese. ${RULE}.`}
              </p>
            </div>
          </TooltipContent>
        </Tooltip>
      )}
      {children && <span className="mx-2 h-5 w-px bg-border" aria-hidden />}
      {children}
    </div>
  )
}
