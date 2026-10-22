import { ChevronDownIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'
import { FILTER_TRIGGER, FILTER_TRIGGER_ACTIVE, statusStyle } from './raci-styles'

interface StatusFilterProps {
  /** Selectable statuses in list order (their order determines the colors). */
  statuses: readonly string[]
  /** Statuses to offer: the list plus statuses only found in tasks. */
  options: readonly string[]
  counts: Readonly<Record<string, number>>
  selected: readonly string[]
  onChange: (selected: string[]) => void
}

/** Dropdown with checkboxes to show only tasks with certain statuses (several at once). */
export function StatusFilter({ statuses, options, counts, selected, onChange }: StatusFilterProps) {
  const chosen = options.filter((status) => selected.includes(status))
  const label =
    chosen.length === 0 ? 'Alle' : chosen.length === 1 ? chosen[0] : `${chosen.length} ausgewählt`

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className={cn(FILTER_TRIGGER, chosen.length > 0 && FILTER_TRIGGER_ACTIVE)}
          aria-label={`Status-Filter: ${label}`}
        >
          {chosen.length === 1 && (
            <span className={cn('size-2 shrink-0 rounded-full', statusStyle(statuses, chosen[0]!).dot)} aria-hidden />
          )}
          <span className="truncate">{chosen.length === 0 ? 'Status' : `Status: ${label}`}</span>
          <ChevronDownIcon className="opacity-60" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel>Nach Status filtern</DropdownMenuLabel>
        {options.map((status) => (
          <DropdownMenuCheckboxItem
            key={status}
            checked={selected.includes(status)}
            // Keep the menu open to select several statuses.
            onSelect={(event) => event.preventDefault()}
            onCheckedChange={(checked) =>
              onChange(checked ? [...selected, status] : selected.filter((entry) => entry !== status))
            }
          >
            <span className={cn('size-2 shrink-0 rounded-full', statusStyle(statuses, status).dot)} aria-hidden />
            <span className="flex-1 truncate">{status}</span>
            <span className="text-xs text-muted-foreground tabular-nums">{counts[status] ?? 0}</span>
          </DropdownMenuCheckboxItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled={chosen.length === 0} onSelect={() => onChange([])}>
          Alle Status anzeigen
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
