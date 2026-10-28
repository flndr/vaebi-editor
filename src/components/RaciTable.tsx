import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ChevronRightIcon,
  ChevronsDownUpIcon,
  ChevronsUpDownIcon,
  LayoutListIcon,
  PencilIcon,
  PlusIcon,
  Rows3Icon,
  Rows4Icon,
  SearchXIcon,
  Trash2Icon,
  TriangleAlertIcon,
  UsersIcon,
} from 'lucide-react'
import { DndContext, closestCenter } from '@dnd-kit/core'
import type { DragEndEvent, DragOverEvent } from '@dnd-kit/core'
import { SortableContext, useSortable } from '@dnd-kit/sortable'
import { useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import type { TaskGroup } from '@/features/raci/raci.filter'
import { INVOLVEMENTS } from '@/features/raci/raci.roles'
import type { RoleStats } from '@/features/raci/raci.roles'
import type { RaciRole } from '@/features/raci/raci.types'
import { sectionNumber } from '@/features/raci/raci.numbering'
import { getTaskIssues } from '@/features/raci/raci.validation'
import { cn } from '@/lib/utils'
import { useCellTooltip } from './cell-tooltip'
import { useGridNavigation } from './grid-navigation'
import { RaciRow } from './RaciRow'
import type { RowCallbacks, SectionOption } from './RaciRow'
import { RoleDistributionBar } from './RoleDistributionBar'
import { INVOLVEMENT_BAR, INVOLVEMENT_LABELS } from './raci-styles'
import {
  dropLineClass,
  headerId,
  keepInPlace,
  sortableAccessibility,
  taskDropTarget,
  useSortableSensors,
  verticalOnly,
} from './sortable'


interface RaciTableProps extends RowCallbacks {
  groups: readonly TaskGroup[]
  roles: readonly RaciRole[]
  sections: readonly SectionOption[]
  statuses: readonly string[]
  /** Status of new tasks; rows only show other statuses. */
  defaultStatus: string
  showGroupHeaders: boolean
  selectedTaskId: string | null
  highlightedTaskId: string | null
  /** A new row whose title field takes the focus (and selection) once. */
  editTitleTaskId: string | null
  /** The title field of `editTitleTaskId` has the focus; the mark can go. */
  onEditTitleStarted: () => void
  hasActiveFilters: boolean
  onResetFilters: () => void
  /** At least one Themenbereich exists (otherwise an empty state invites to create one). */
  hasSections: boolean
  onAddTask: () => void
  onAddSection: () => void
  onAddRole: () => void
  onEditRole: (roleId: string) => void
  onMoveRole: (roleId: string, delta: -1 | 1) => void
  onDeleteRole: (roleId: string) => void
  /** Per role: how it takes part in the tasks of the current scope (bar in the column header). */
  roleStats: Readonly<Record<string, RoleStats>>
  /** Opens the page of this role. */
  onShowRole: (roleId: string) => void
  /** Folded Themenbereiche (only with group headers); their tasks are not shown. */
  collapsedSectionIds: ReadonlySet<string>
  onToggleSection: (sectionId: string) => void
  onSetAllCollapsed: (collapsed: boolean) => void
  /** Folding is off while searching or filtering: every Themenbereich with matches is shown. */
  canCollapse: boolean
  /** Compact rows: status dot and title on one line. */
  compact: boolean
  onCompactChange: (compact: boolean) => void
  /** Escape in the table (no menu open) closes the task details. */
  onCloseDetails: () => void
  /** Drag and drop is possible (no search or filter active). */
  sortable: boolean
  onPlaceTask: (taskId: string, sectionId: string, index: number) => void
  /** Tablets: narrower columns – role names only in the tooltip, so seven roles fit next to the sidebar. */
  dense?: boolean
}

/**
 * Column hover in the style of the row hover: hovering a role cell or its header tints the whole
 * column. Pure CSS via `:has()`, so moving the mouse never re-renders the table; one rule per role
 * column because the columns come from the data. Selected rows keep their own highlight.
 */
function columnHoverCss(columnCount: number): string {
  return Array.from({ length: columnCount }, (_, i) => {
    const hovered = `[data-raci-table]:has([data-col="${i}"]:hover)`
    const focused = `[data-raci-table]:has([data-col="${i}"] :focus-visible)`
    return [
      `${hovered} tbody tr:not([data-selected="true"]) > [data-col="${i}"] { background-color: var(--muted); }`,
      `${hovered} thead [data-col="${i}"] { color: var(--foreground); background-color: color-mix(in oklab, var(--muted), var(--foreground) 6%); }`,
      // The same for the cell reached with the keyboard.
      `${focused} tbody tr:not([data-selected="true"]) > [data-col="${i}"] { background-color: var(--muted); }`,
      `${focused} thead [data-col="${i}"] { color: var(--foreground); background-color: color-mix(in oklab, var(--muted), var(--foreground) 6%); }`,
    ].join('\n')
  }).join('\n')
}

export function RaciTable({
  groups,
  roles,
  sections,
  statuses,
  defaultStatus,
  showGroupHeaders,
  selectedTaskId,
  highlightedTaskId,
  editTitleTaskId,
  onEditTitleStarted,
  hasActiveFilters,
  onResetFilters,
  hasSections,
  onAddTask,
  onAddSection,
  onAddRole,
  onEditRole,
  onMoveRole,
  onDeleteRole,
  roleStats,
  onShowRole,
  collapsedSectionIds,
  onToggleSection,
  onSetAllCollapsed,
  canCollapse,
  compact,
  onCompactChange,
  onCloseDetails,
  sortable,
  onPlaceTask,
  dense = false,
  ...callbacks
}: RaciTableProps) {
  const columnCount = roles.length + 2
  const taskCount = groups.reduce((sum, group) => sum + group.tasks.length, 0)
  const sensors = useSortableSensors()
  // One tooltip for all cells (role, meanings, combination and named decision).
  const scrollRef = useRef<HTMLDivElement>(null)
  useCellTooltip(scrollRef)
  // Arrow keys between the cells; the table is one stop in the tab order.
  useGridNavigation(scrollRef, onCloseDetails)
  const [drop, setDrop] = useState<{ id: string; after: boolean } | null>(null)
  const isOpen = (sectionId: string) => !showGroupHeaders || !canCollapse || !collapsedSectionIds.has(sectionId)
  const allCollapsed = groups.length > 0 && groups.every((group) => !isOpen(group.section.id))
  // Rows of folded Themenbereiche are not rendered; a task dropped on their header goes to the top.
  const rowIds = useMemo(
    () =>
      groups.flatMap((group) => [
        ...(showGroupHeaders ? [headerId(group.section.id)] : []),
        ...(!showGroupHeaders || !canCollapse || !collapsedSectionIds.has(group.section.id)
          ? group.tasks.map((task) => task.id)
          : []),
      ]),
    [groups, showGroupHeaders, canCollapse, collapsedSectionIds],
  )
  // Themenbereich numbers come from their IDs (S03 → 3) and stay when reordering, like task numbers.
  const sectionNumbers = useMemo(
    () => new Map(sections.map((section, index) => [section.id, sectionNumber(section.id, index)])),
    [sections],
  )
  // In a single Themenbereich the target section is fixed; in "Alle Aufgaben" the headers decide.
  const fixedSectionId = showGroupHeaders ? null : (groups[0]?.section.id ?? null)

  const handleDragOver = ({ active, over }: DragOverEvent) => {
    if (!over || over.id === active.id) return setDrop(null)
    setDrop({
      id: String(over.id),
      after: rowIds.indexOf(String(over.id)) > rowIds.indexOf(String(active.id)),
    })
  }
  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    setDrop(null)
    if (!over || over.id === active.id) return
    const target = taskDropTarget(rowIds, String(active.id), String(over.id), fixedSectionId)
    if (target) onPlaceTask(String(active.id), target.sectionId, target.index)
  }
  const lineFor = (id: string) => (drop?.id === id ? (drop.after ? 'after' : 'before') : null)

  return (
    <div ref={scrollRef} className="min-h-0 flex-1 overflow-auto" data-testid="raci-table-scroll">
      <style>{columnHoverCss(roles.length)}</style>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        modifiers={[verticalOnly]}
        accessibility={sortableAccessibility}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
        onDragCancel={() => setDrop(null)}
      >
        <table data-raci-table className="w-full min-w-max border-separate border-spacing-0 text-sm">
          <colgroup>
            <col className={dense ? 'w-60' : 'w-[24rem]'} />
            {roles.map((role) => (
              <col key={role.id} className={dense ? 'w-15' : 'w-28'} />
            ))}
            <col className="w-12" />
          </colgroup>
          <thead>
            <tr className="[&>th]:sticky [&>th]:top-0 [&>th]:border-b [&>th]:bg-muted [&>th]:py-2.5 [&>th]:font-semibold [&>th]:text-foreground/85">
              <th scope="col" className="left-0 z-30 border-r px-3 text-left align-bottom">
                <div className={cn('flex items-center justify-between gap-2', dense ? 'min-w-52' : 'min-w-72')}>
                  Aufgabe
                  <span className="flex gap-0.5 font-normal">
                    {showGroupHeaders && groups.length > 0 && (
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        className="text-muted-foreground hover:text-foreground"
                        disabled={!canCollapse}
                        onClick={() => onSetAllCollapsed(!allCollapsed)}
                        aria-label={allCollapsed ? 'Alle Themenbereiche ausklappen' : 'Alle Themenbereiche einklappen'}
                        title={
                          canCollapse
                            ? allCollapsed
                              ? 'Alle Themenbereiche ausklappen'
                              : 'Alle Themenbereiche einklappen'
                            : 'Beim Suchen und Filtern sind alle Themenbereiche mit Treffern aufgeklappt'
                        }
                      >
                        {allCollapsed ? <ChevronsUpDownIcon /> : <ChevronsDownUpIcon />}
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      aria-pressed={compact}
                      onClick={() => onCompactChange(!compact)}
                      aria-label="Kompakte Zeilen"
                      title={compact ? 'Zeilen mit Status und Ergebnis zeigen' : 'Kompakte Zeilen: nur Status und Bezeichnung'}
                      className={cn(
                        'text-muted-foreground hover:text-foreground',
                        compact && 'bg-blue-50 text-blue-700 hover:text-blue-700 dark:bg-blue-500/15 dark:text-blue-300',
                      )}
                    >
                      {compact ? <Rows4Icon /> : <Rows3Icon />}
                    </Button>
                  </span>
                </div>
              </th>
              {roles.map((role, index) => (
                <th
                  scope="col"
                  key={role.id}
                  data-col={index}
                  aria-label={`${role.name} (${role.id})`}
                  className="z-20 px-1.5 text-center align-bottom transition-colors"
                >
                  <RoleHeader
                    role={role}
                    stats={roleStats[role.id]}
                    dense={dense}
                    onShow={onShowRole}
                    isFirst={index === 0}
                    isLast={index === roles.length - 1}
                    onEdit={onEditRole}
                    onMove={onMoveRole}
                    onDelete={onDeleteRole}
                  />
                </th>
              ))}
              <th scope="col" className="z-20 px-1.5 text-center align-bottom">
                {roles.length === 0 ? (
                  <Button variant="outline" size="sm" onClick={onAddRole}>
                    <PlusIcon /> Rolle hinzufügen
                  </Button>
                ) : (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button variant="ghost" size="icon-sm" aria-label="Rolle hinzufügen" onClick={onAddRole}>
                        <PlusIcon />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Rolle (Spalte) hinzufügen</TooltipContent>
                  </Tooltip>
                )}
              </th>
            </tr>
          </thead>
          <SortableContext items={rowIds} strategy={keepInPlace}>
            <tbody>
              {groups.map((group, index) => (
                <GroupRows
                  key={group.section.id}
                  group={group}
                  number={sectionNumbers.get(group.section.id) ?? ''}
                  first={index === 0}
                  compact={compact}
                  roles={roles}
                  columnCount={columnCount}
                  showHeader={showGroupHeaders}
                  open={isOpen(group.section.id)}
                  canCollapse={canCollapse}
                  onToggle={onToggleSection}
                  dropLine={lineFor(headerId(group.section.id))}
                >
                  {isOpen(group.section.id) && group.tasks.map((task) => (
                    <RaciRow
                      key={task.id}
                      task={task}
                      sectionId={group.section.id}
                      roles={roles}
                      sections={sections}
                      statuses={statuses}
                      defaultStatus={defaultStatus}
                      selected={task.id === selectedTaskId}
                      highlighted={task.id === highlightedTaskId}
                      editTitle={task.id === editTitleTaskId}
                      onEditTitleStarted={onEditTitleStarted}
                      sortable={sortable}
                      dropLine={lineFor(task.id)}
                      compact={compact}
                      dense={dense}
                      {...callbacks}
                    />
                  ))}
                </GroupRows>
              ))}
            </tbody>
          </SortableContext>
        </table>
      </DndContext>
      {!hasSections ? (
        <div className="sticky left-0 flex max-w-xl flex-col items-start gap-3 px-6 py-12 text-muted-foreground">
          <LayoutListIcon className="size-8 text-muted-foreground/50" aria-hidden />
          <p className="text-base font-medium text-foreground">Noch keine Themenbereiche</p>
          <p className="text-sm">
            Legen Sie in der Seitenleiste einen ersten Themenbereich an. Danach können Sie Zeilen (Aufgaben) und
            über <PlusIcon className="inline size-3.5 align-[-2px]" aria-label="Plus" /> im Tabellenkopf Rollen
            (Spalten) hinzufügen.
          </p>
          <Button variant="outline" onClick={onAddSection}>
            <PlusIcon /> Neuer Themenbereich
          </Button>
        </div>
      ) : (
        <div className="sticky left-0 flex w-max flex-col items-start gap-3 px-3 py-3">
          {taskCount === 0 && hasActiveFilters && (
            <div className="flex items-center gap-3 px-1 py-4 text-sm text-muted-foreground">
              <SearchXIcon className="size-5 text-muted-foreground/60" aria-hidden />
              Keine Aufgaben entsprechen der Suche oder dem Filter.
              <Button variant="outline" size="sm" onClick={onResetFilters}>
                Suche und Filter zurücksetzen
              </Button>
            </div>
          )}
          {taskCount === 0 && !hasActiveFilters && (
            <p className="px-1 pt-2 text-sm text-muted-foreground">Noch keine Aufgaben.</p>
          )}
          <Button variant="ghost" className="text-muted-foreground hover:text-foreground" onClick={onAddTask}>
            <PlusIcon /> Zeile hinzufügen
          </Button>
        </div>
      )}
    </div>
  )
}

interface GroupHeaderProps {
  group: TaskGroup
  /** Number of the Themenbereich ("1"), the first part of its task numbers. */
  number: string
  /** The first header in the table (no separator above it). */
  first: boolean
  compact: boolean
  roles: readonly RaciRole[]
  columnCount: number
  /** The tasks are shown (not folded). */
  open: boolean
  canCollapse: boolean
  onToggle: (sectionId: string) => void
  dropLine: 'before' | 'after' | null
}

function GroupRows({ showHeader, children, ...header }: GroupHeaderProps & { showHeader: boolean; children: ReactNode }) {
  return (
    <>
      {showHeader && <GroupHeaderRow {...header} />}
      {children}
    </>
  )
}

/**
 * Header row of a Themenbereich: number, title, number of tasks and how many of them are
 * incomplete. Folds and unfolds its tasks; a drop target for tasks, but not draggable itself.
 */
function GroupHeaderRow({
  group,
  number,
  first,
  compact,
  roles,
  columnCount,
  open,
  canCollapse,
  onToggle,
  dropLine,
}: GroupHeaderProps) {
  const { setNodeRef } = useSortable({
    id: headerId(group.section.id),
    disabled: { draggable: true, droppable: false },
  })
  const count = group.tasks.length
  const incomplete = group.tasks.filter((task) => getTaskIssues(task, roles).length > 0).length
  return (
    <tr ref={setNodeRef}>
      <td
        colSpan={columnCount}
        className={cn('border-b bg-card p-0', !first && 'border-t-[6px] border-t-muted/60', dropLineClass(dropLine))}
      >
        <button
          type="button"
          aria-expanded={open}
          disabled={!canCollapse}
          tabIndex={-1}
          data-grid-cell="section"
          onClick={() => onToggle(group.section.id)}
          // ← folds, → unfolds (like a tree); ↑/↓ are the table's navigation.
          onKeyDown={(event) => {
            if ((event.key === 'ArrowLeft' && open) || (event.key === 'ArrowRight' && !open)) {
              event.preventDefault()
              onToggle(group.section.id)
            }
          }}
          title={canCollapse ? (open ? 'Einklappen' : 'Ausklappen') : undefined}
          className={cn(
            'group/section sticky left-0 flex w-max scroll-mt-24 scroll-mb-2 items-center gap-2.5 rounded-sm px-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset',
            compact ? 'pt-3 pb-2' : 'pt-4 pb-2.5',
          )}
        >
          <ChevronRightIcon
            aria-hidden
            className={cn(
              'size-4 text-muted-foreground transition-transform group-hover/section:text-foreground',
              open && 'rotate-90',
              !canCollapse && 'opacity-40',
            )}
          />
          <span
            aria-hidden
            className="min-w-6 rounded-md bg-blue-50 px-1.5 py-0.5 text-center font-mono text-xs font-semibold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300"
          >
            {number}
          </span>
          <span className="text-[15px] font-semibold text-foreground">{group.section.title}</span>
          <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
            {count} {count === 1 ? 'Aufgabe' : 'Aufgaben'}
          </span>
          {incomplete > 0 && (
            <span className="inline-flex items-center gap-1 text-xs text-amber-700 dark:text-amber-300">
              <TriangleAlertIcon className="size-3.5 text-amber-500" aria-hidden />
              {incomplete} unvollständig
            </span>
          )}
        </button>
      </td>
    </tr>
  )
}

/**
 * Column header of a role: abbreviation on top, the name (cut off if long) below; opens a menu to
 * edit, move or delete.
 */
function RoleHeader({
  role,
  stats,
  dense,
  onShow,
  isFirst,
  isLast,
  onEdit,
  onMove,
  onDelete,
}: {
  role: RaciRole
  stats: RoleStats | undefined
  dense: boolean
  onShow: (roleId: string) => void
  isFirst: boolean
  isLast: boolean
  onEdit: (roleId: string) => void
  onMove: (roleId: string, delta: -1 | 1) => void
  onDelete: (roleId: string) => void
}) {
  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={`${role.name} (${role.id})`}
              className="mx-auto flex max-w-full cursor-pointer flex-col items-center gap-0.5 rounded px-1 outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              <span className="text-sm font-semibold tracking-wide">{role.id}</span>
              {!dense && <span className="max-w-24 truncate text-[11px] font-normal text-muted-foreground">{role.name}</span>}
              {stats && stats.total > 0 && (
                <RoleDistributionBar roleId={role.id} stats={stats} className={cn('mt-1', dense ? 'w-10' : 'w-16')} />
              )}
            </button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="max-w-80">
          <div className="flex flex-col">
            <p className="font-semibold">
              {role.name} ({role.id})
            </p>
            {role.description && <p className="mt-0.5 opacity-80">{role.description}</p>}
            {stats && stats.total > 0 && (
              <div className="mt-1.5 border-t border-background/20 pt-1.5">
                <p className="opacity-80">
                  In {stats.total} {stats.total === 1 ? 'Aufgabe' : 'Aufgaben'}:
                </p>
                <ul>
                  {INVOLVEMENTS.map((involvement) =>
                    stats.involvement[involvement] > 0 ? (
                      <li key={involvement} className="flex items-center gap-1.5 whitespace-nowrap">
                        <span
                          aria-hidden
                          className={cn(
                            'inline-block h-2 w-3 shrink-0 rounded-sm',
                            INVOLVEMENT_BAR[involvement],
                            involvement === 'none' && 'ring-1 ring-background/50',
                          )}
                        />
                        {INVOLVEMENT_LABELS[involvement]}: {stats.involvement[involvement]}
                      </li>
                    ) : null,
                  )}
                </ul>
              </div>
            )}
          </div>
        </TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="center" className="w-52">
        <DropdownMenuItem onSelect={() => onShow(role.id)}>
          <UsersIcon /> Rollenseite
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => onEdit(role.id)}>
          <PencilIcon /> Rolle bearbeiten…
        </DropdownMenuItem>
        <DropdownMenuItem disabled={isFirst} onSelect={() => onMove(role.id, -1)}>
          <ArrowLeftIcon /> Nach links
        </DropdownMenuItem>
        <DropdownMenuItem disabled={isLast} onSelect={() => onMove(role.id, 1)}>
          <ArrowRightIcon /> Nach rechts
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={() => onDelete(role.id)}>
          <Trash2Icon /> Rolle löschen…
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
