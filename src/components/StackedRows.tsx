import { ChevronRightIcon, LayoutListIcon, PanelRightOpenIcon, PlusIcon, SearchXIcon, TriangleAlertIcon } from 'lucide-react'
import { memo } from 'react'
import { Button } from '@/components/ui/button'
import type { TaskGroup } from '@/features/raci/raci.filter'
import type { RaciCellValue, RaciRole, RaciTask } from '@/features/raci/raci.types'
import { sectionNumber, taskNumber } from '@/features/raci/raci.numbering'
import { describeTaskIssue, getTaskIssues } from '@/features/raci/raci.validation'
import { cn } from '@/lib/utils'
import { RaciCell } from './RaciCell'
import { STATUS_CHIP, TASK_NUMBER, statusStyle } from './raci-styles'

export interface StackedRowsProps {
  groups: readonly TaskGroup[]
  roles: readonly RaciRole[]
  statuses: readonly string[]
  /** Status of new tasks; rows only show other statuses. */
  defaultStatus: string
  showGroupHeaders: boolean
  collapsedSectionIds: ReadonlySet<string>
  onToggleSection: (sectionId: string) => void
  /** Folding is off while searching or filtering. */
  canCollapse: boolean
  highlightedTaskId: string | null
  hasActiveFilters: boolean
  onResetFilters: () => void
  hasSections: boolean
  onAddSection: () => void
  onAddTask: () => void
  /** Opens the details of a task (the only place to edit title, Ergebnis and status on a phone). */
  onSelect: (taskId: string) => void
  onAssign: (taskId: string, roleId: string, value: RaciCellValue) => void
  onToggleDecision: (taskId: string, roleId: string) => void
  onSetCell: (taskId: string, roleId: string, value: RaciCellValue, decision: boolean) => void
}

/** Size of a phone cell: 40 × 44 px, so seven roles fit into one line of a 390 px screen. */
const PHONE_CELL = 'h-11 w-10 min-w-0 bg-foreground/[0.04] px-0 active:bg-foreground/[0.08]'

/**
 * The matrix on phones: one block per task – number and title on top, below it one cell per role
 * with the role's Kürzel above. Cells show their letters as plain colored text and open the usual
 * cell menu; no horizontal scrolling.
 */
export function StackedRows({
  groups,
  roles,
  statuses,
  defaultStatus,
  showGroupHeaders,
  collapsedSectionIds,
  onToggleSection,
  canCollapse,
  highlightedTaskId,
  hasActiveFilters,
  onResetFilters,
  hasSections,
  onAddSection,
  onAddTask,
  onSelect,
  onAssign,
  onToggleDecision,
  onSetCell,
}: StackedRowsProps) {
  const taskCount = groups.reduce((sum, group) => sum + group.tasks.length, 0)
  return (
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-28" data-testid="stacked-rows">
      {groups.map((group, index) => {
        const open = !showGroupHeaders || !canCollapse || !collapsedSectionIds.has(group.section.id)
        return (
          <section key={group.section.id} aria-label={group.section.title}>
            {showGroupHeaders && (
              <GroupHeader
                group={group}
                number={sectionNumber(group.section.id, index)}
                roles={roles}
                open={open}
                canCollapse={canCollapse}
                onToggle={() => onToggleSection(group.section.id)}
              />
            )}
            {open && (
              <ul className="divide-y divide-border/70">
                {group.tasks.map((task) => (
                  <StackedRow
                    key={task.id}
                    task={task}
                    roles={roles}
                    statuses={statuses}
                    defaultStatus={defaultStatus}
                    highlighted={task.id === highlightedTaskId}
                    onSelect={onSelect}
                    onAssign={onAssign}
                    onToggleDecision={onToggleDecision}
                    onSetCell={onSetCell}
                  />
                ))}
              </ul>
            )}
          </section>
        )
      })}
      {!hasSections ? (
        <div className="flex flex-col items-start gap-3 px-4 py-10 text-muted-foreground">
          <LayoutListIcon className="size-8 text-muted-foreground/50" aria-hidden />
          <p className="text-base font-medium text-foreground">Noch keine Themenbereiche</p>
          <p className="text-sm">Legen Sie einen ersten Themenbereich an. Danach können Sie Aufgaben und Rollen hinzufügen.</p>
          <Button variant="outline" onClick={onAddSection}>
            <PlusIcon /> Neuer Themenbereich
          </Button>
        </div>
      ) : taskCount === 0 && hasActiveFilters ? (
        <div className="flex flex-col items-start gap-3 px-4 py-6 text-sm text-muted-foreground">
          <span className="flex items-center gap-2">
            <SearchXIcon className="size-5 text-muted-foreground/60" aria-hidden />
            Keine Aufgaben entsprechen der Suche oder dem Filter.
          </span>
          <Button variant="outline" size="sm" onClick={onResetFilters}>
            Suche und Filter zurücksetzen
          </Button>
        </div>
      ) : taskCount === 0 ? (
        <div className="flex flex-col items-start gap-3 px-4 py-6 text-sm text-muted-foreground">
          Noch keine Aufgaben.
          <Button variant="outline" size="sm" onClick={onAddTask}>
            <PlusIcon /> Zeile hinzufügen
          </Button>
        </div>
      ) : null}
    </div>
  )
}

/** Header of a Themenbereich: number, title, number of tasks and how many are incomplete; folds its tasks. */
function GroupHeader({
  group,
  number,
  roles,
  open,
  canCollapse,
  onToggle,
}: {
  group: TaskGroup
  number: string
  roles: readonly RaciRole[]
  open: boolean
  canCollapse: boolean
  onToggle: () => void
}) {
  const count = group.tasks.length
  const incomplete = group.tasks.filter((task) => getTaskIssues(task, roles).length > 0).length
  return (
    <button
      type="button"
      aria-expanded={open}
      disabled={!canCollapse}
      onClick={onToggle}
      title={canCollapse ? undefined : 'Beim Suchen und Filtern sind alle Themenbereiche mit Treffern aufgeklappt'}
      className="sticky top-0 z-10 flex w-full items-center gap-2 border-b bg-card/95 px-3 py-2.5 text-left outline-none backdrop-blur-sm focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset"
    >
      <ChevronRightIcon
        aria-hidden
        className={cn('size-4 text-muted-foreground transition-transform', open && 'rotate-90', !canCollapse && 'opacity-40')}
      />
      <span
        aria-hidden
        className="min-w-6 rounded-md bg-blue-50 px-1.5 py-0.5 text-center font-mono text-xs font-semibold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300"
      >
        {number}
      </span>
      <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">{group.section.title}</span>
      <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground" aria-label={`${count} ${count === 1 ? 'Aufgabe' : 'Aufgaben'}`}>
        {count}
      </span>
      {incomplete > 0 && (
        <span className="inline-flex items-center gap-1 text-xs text-amber-700 dark:text-amber-300" title={`${incomplete} unvollständig`}>
          <TriangleAlertIcon className="size-3.5 text-amber-500" aria-hidden />
          {incomplete}
        </span>
      )}
    </button>
  )
}

const StackedRow = memo(function StackedRow({
  task,
  roles,
  statuses,
  defaultStatus,
  highlighted,
  onSelect,
  onAssign,
  onToggleDecision,
  onSetCell,
}: {
  task: RaciTask
  roles: readonly RaciRole[]
  statuses: readonly string[]
  defaultStatus: string
  highlighted: boolean
} & Pick<StackedRowsProps, 'onSelect' | 'onAssign' | 'onToggleDecision' | 'onSetCell'>) {
  const issues = getTaskIssues(task, roles)
  const showStatus = task.status !== defaultStatus
  return (
    <li
      data-stacked-task={task.id}
      className={cn(
        'flex flex-col gap-2 px-3 py-2.5',
        highlighted && 'animate-row-flash',
        showStatus && statusStyle(statuses, task.status).stripe,
      )}
    >
      <div className="flex items-start gap-2">
        <span className={cn(TASK_NUMBER, 'w-8 shrink-0 pt-1')}>{taskNumber(task.id)}</span>
        <div className="flex min-w-0 flex-1 flex-col gap-1 pt-0.5">
          <span className="text-sm leading-snug">{task.title}</span>
          {showStatus && (
            <span>
              <span className={STATUS_CHIP}>
                <span className={cn('size-2 shrink-0 rounded-full', statusStyle(statuses, task.status).dot)} aria-hidden />
                <span className="truncate">{task.status}</span>
              </span>
            </span>
          )}
        </div>
        {issues.length > 0 && (
          <TriangleAlertIcon
            className="mt-1 size-4 shrink-0 text-amber-500"
            role="img"
            aria-label={issues.map(describeTaskIssue).join('; ')}
          />
        )}
        <Button
          variant="ghost"
          size="icon-sm"
          className="-mr-1 shrink-0 text-muted-foreground"
          aria-label={`Details zu „${task.title}“`}
          onClick={() => onSelect(task.id)}
        >
          <PanelRightOpenIcon />
        </Button>
      </div>
      <div className="flex flex-wrap gap-x-1.5 gap-y-1.5 pl-8">
        {roles.map((role) => (
          <div key={role.id} className="flex w-10 flex-col items-center gap-0.5">
            <span className="text-[10px] font-semibold tracking-wide text-muted-foreground" aria-hidden>
              {role.id}
            </span>
            <RaciCell
              appearance="letters"
              className={PHONE_CELL}
              value={task.assignments[role.id] ?? ''}
              label={`${role.id} für „${task.title}“`}
              roleLabel={`${role.name} (${role.id})`}
              onChange={(value) => onAssign(task.id, role.id, value)}
              onSetState={(value, decision) => onSetCell(task.id, role.id, value, decision)}
              decision={task.decisionAuthority === role.id}
              decisionHolder={task.decisionAuthority ?? null}
              onToggleDecision={() => onToggleDecision(task.id, role.id)}
            />
          </div>
        ))}
      </div>
    </li>
  )
})
