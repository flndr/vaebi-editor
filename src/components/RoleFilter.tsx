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
import { NO_ACCOUNTABLE, NO_DECISION } from '@/features/raci/raci.filter'
import type { ResponsibilityLetter } from '@/features/raci/raci.roles'
import type { RaciRole } from '@/features/raci/raci.types'
import { cn } from '@/lib/utils'
import { ResponsibilityBadge } from './RaciCell'
import { FILTER_TRIGGER, FILTER_TRIGGER_ACTIVE } from './raci-styles'

/** The two role filters: who decides (E) and who is accountable (V). */
const KINDS = {
  decision: {
    letter: 'E',
    title: 'Entscheidung',
    ariaLabel: 'Entscheidungs-Filter',
    menuLabel: 'Nach Entscheidungsbefugnis filtern',
    verb: 'entscheidet',
    noneKey: NO_DECISION,
    noneLabel: 'Ohne Entscheidungsbefugnis',
  },
  accountable: {
    letter: 'V',
    title: 'Verantwortung',
    ariaLabel: 'Verantwortungs-Filter',
    menuLabel: 'Nach Ergebnisverantwortung (V) filtern',
    verb: 'verantwortet',
    noneKey: NO_ACCOUNTABLE,
    noneLabel: 'Ohne Verantwortung',
  },
} as const satisfies Record<string, { letter: ResponsibilityLetter } & Record<string, string>>

interface RoleFilterProps {
  kind: keyof typeof KINDS
  roles: readonly RaciRole[]
  counts: Readonly<Record<string, number>>
  /** Role IDs and/or the "none" key of the kind (`NO_DECISION`, `NO_ACCOUNTABLE`). */
  selected: readonly string[]
  onChange: (selected: string[]) => void
}

/**
 * Filter by the role with decision authority (E) or by the role(s) with V – several roles and
 * "none" can be combined.
 */
export function RoleFilter({ kind, roles, counts, selected, onChange }: RoleFilterProps) {
  const config = KINDS[kind]
  const options = [
    ...roles.map((role) => ({ key: role.id, label: `${role.id} ${config.verb}`, hint: role.name })),
    { key: config.noneKey, label: config.noneLabel, hint: '' },
  ]
  const chosen = options.filter((option) => selected.includes(option.key))
  const label = chosen.length === 0 ? 'Alle' : chosen.length === 1 ? chosen[0]!.label : `${chosen.length} ausgewählt`

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className={cn(FILTER_TRIGGER, chosen.length > 0 && FILTER_TRIGGER_ACTIVE)}
          aria-label={`${config.ariaLabel}: ${label}`}
        >
          <span className="truncate">
            {chosen.length === 0 ? config.title : chosen.length === 1 ? label : `${config.title}: ${label}`}
          </span>
          <ChevronDownIcon className="opacity-60" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuLabel>{config.menuLabel}</DropdownMenuLabel>
        {options.map((option) => (
          <DropdownMenuCheckboxItem
            key={option.key}
            checked={selected.includes(option.key)}
            // Keep the menu open to select several options.
            onSelect={(event) => event.preventDefault()}
            onCheckedChange={(checked) =>
              onChange(checked ? [...selected, option.key] : selected.filter((entry) => entry !== option.key))
            }
          >
            {option.key === config.noneKey ? (
              <span className="inline-flex size-5 shrink-0 items-center justify-center rounded border border-dashed text-[11px] font-bold text-muted-foreground">
                {config.letter}
              </span>
            ) : (
              <ResponsibilityBadge letter={config.letter} />
            )}
            <span className="min-w-0 flex-1 truncate">
              {option.label}
              {option.hint && <span className="ml-1 text-xs text-muted-foreground">({option.hint})</span>}
            </span>
            <span className="text-xs text-muted-foreground tabular-nums">{counts[option.key] ?? 0}</span>
          </DropdownMenuCheckboxItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled={chosen.length === 0} onSelect={() => onChange([])}>
          Alle anzeigen
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
