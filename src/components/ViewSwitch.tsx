import { FileTextIcon, TableIcon, UsersIcon } from 'lucide-react'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { cn } from '@/lib/utils'
import { SEGMENTED, SEGMENTED_ITEM } from './raci-styles'

/**
 * The views of the main area: the matrix of tasks, the overview of roles, the documentation – and
 * the comparison of two versions, which is opened from the menu ⋯ (not part of the switch).
 */
export type MainView = 'tasks' | 'roles' | 'docs' | 'compare'

const ITEMS = [
  { value: 'tasks', label: 'Aufgaben', Icon: TableIcon },
  { value: 'roles', label: 'Rollen', Icon: UsersIcon },
  { value: 'docs', label: 'Dokumentation', Icon: FileTextIcon },
] as const

export function ViewSwitch({ view, onChange }: { view: MainView; onChange: (view: MainView) => void }) {
  return (
    <ToggleGroup
      type="single"
      size="sm"
      spacing={0}
      className={SEGMENTED}
      value={view}
      // Clicking the active item again reports it once more (e.g. back from a role page to the list).
      onValueChange={(value) => onChange((value || view) as MainView)}
      aria-label="Ansicht"
    >
      {ITEMS.map(({ value, label, Icon }) => (
        <ToggleGroupItem key={value} value={value} title={label} className={SEGMENTED_ITEM}>
          <Icon aria-hidden />
          {/* Narrower than 1360 px the header has room for the icons only. */}
          <span className="max-[1359px]:sr-only">{label}</span>
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}

/** Phones: the views as a bar at the bottom of the screen (within reach of the thumb), with labels. */
export function ViewTabBar({ view, onChange }: { view: MainView; onChange: (view: MainView) => void }) {
  return (
    <nav aria-label="Ansicht" className="border-t bg-card pb-[env(safe-area-inset-bottom)]">
      <div className="grid grid-cols-3">
        {ITEMS.map(({ value, label, Icon }) => {
          // The comparison is opened from the matrix, so its tab stays marked.
          const active = view === value || (view === 'compare' && value === 'tasks')
          return (
            <button
              key={value}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => onChange(value)}
              className={cn(
                'flex flex-col items-center gap-0.5 py-1.5 text-[11px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset',
                active ? 'text-primary' : 'text-muted-foreground',
              )}
            >
              <span className={cn('rounded-full px-4 py-0.5', active && 'bg-primary/10')}>
                <Icon className="size-5" aria-hidden />
              </span>
              {label}
            </button>
          )
        })}
      </div>
    </nav>
  )
}
