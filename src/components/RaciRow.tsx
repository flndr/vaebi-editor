import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import {
  CircleDotIcon,
  CopyIcon,
  FolderInputIcon,
  GripVerticalIcon,
  MoreVerticalIcon,
  PanelRightOpenIcon,
  PencilIcon,
  Trash2Icon,
  TriangleAlertIcon,
} from 'lucide-react'
import { memo, useCallback, useEffect, useRef, useState } from 'react'
import type { ComponentProps, KeyboardEvent } from 'react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import type { TaskPatch } from '@/features/raci/raci.operations'
import type { RaciCellValue, RaciRole, RaciTask } from '@/features/raci/raci.types'
import { taskNumber } from '@/features/raci/raci.numbering'
import { describeTaskIssue, getTaskIssues } from '@/features/raci/raci.validation'
import { cn } from '@/lib/utils'
import { lazyTriggerHandlers } from './lazy-trigger'
import { InlineText } from './InlineText'
import { RaciCell } from './RaciCell'
import { STATUS_CHIP, TASK_NUMBER, statusStyle } from './raci-styles'
import { dropLineClass } from './sortable'

export interface SectionOption {
  id: string
  title: string
  icon?: string
}

export interface RowCallbacks {
  onSelect: (taskId: string) => void
  /** Saves title or outcome edited in place. */
  onUpdateTask: (taskId: string, patch: TaskPatch) => void
  onAssign: (taskId: string, roleId: string, value: RaciCellValue) => void
  onDuplicate: (taskId: string) => void
  onDelete: (taskId: string) => void
  onMove: (taskId: string, sectionId: string) => void
  onSetStatus: (taskId: string, status: string) => void
  /** Gives the role the decision authority (E) of the task, or removes it. */
  onToggleDecision: (taskId: string, roleId: string) => void
  /** Sets value and E of a cell in one step (cell menu, e.g. "V + E"). */
  onSetCell: (taskId: string, roleId: string, value: RaciCellValue, decision: boolean) => void
}

interface RaciRowProps extends RowCallbacks {
  task: RaciTask
  sectionId: string
  roles: readonly RaciRole[]
  sections: readonly SectionOption[]
  selected: boolean
  highlighted: boolean
  /** Put the title into editing with all text selected (a row just added). */
  editTitle: boolean
  /** Called once the title field has the focus. */
  onEditTitleStarted: () => void
  /** Selectable task statuses; their order determines the status colors. */
  statuses: readonly string[]
  /** Status of new tasks; rows only show a status (and its stripe) when it differs from this one. */
  defaultStatus: string
  /** Drag and drop is possible (no search or filter active). */
  sortable: boolean
  /** Insertion line while another row is dragged over this one. */
  dropLine: 'before' | 'after' | null
  /** Compact rows: status dot and title on one line, no Ergebnis. */
  compact: boolean
  /** Tablets: narrower task column and cells (see RaciTable). */
  dense?: boolean
}



// Backgrounds sit on the cells (not the row) so the sticky title column stays opaque.
const cellClass =
  'border-b border-border/70 bg-card transition-colors group-hover/row:bg-muted group-has-[:focus-visible]/row:bg-muted group-data-[selected=true]/row:bg-blue-50 dark:group-data-[selected=true]/row:bg-blue-950'

export const RaciRow = memo(function RaciRow({
  task,
  sectionId,
  roles,
  sections,
  selected,
  highlighted,
  editTitle,
  onEditTitleStarted,
  onSelect,
  onUpdateTask,
  onAssign,
  onDuplicate,
  onDelete,
  onMove,
  onSetStatus,
  onToggleDecision,
  onSetCell,
  statuses,
  defaultStatus,
  sortable,
  dropLine,
  compact,
  dense = false,
}: RaciRowProps) {
  const rowRef = useRef<HTMLTableRowElement>(null)
  const titleRef = useRef<HTMLTextAreaElement>(null)
  // The task cell is the row's stop in the table's keyboard navigation (see grid-navigation.ts).
  const taskCellRef = useRef<HTMLTableCellElement>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const menuFromKeyboard = useRef(false)
  const focusTaskCell = useCallback(() => taskCellRef.current?.focus(), [])
  const issues = getTaskIssues(task, roles)
  const showStatus = task.status !== defaultStatus
  const number = taskNumber(task.id)
  const setStatus = useCallback((status: string) => onSetStatus(task.id, status), [onSetStatus, task.id])
  const issueText = issues.map(describeTaskIssue).join('; ')
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    disabled: !sortable,
  })
  const setRowRef = useCallback(
    (element: HTMLTableRowElement | null) => {
      rowRef.current = element
      setNodeRef(element)
    },
    [setNodeRef],
  )
  const lineClass = dropLineClass(dropLine)

  useEffect(() => {
    if (highlighted) rowRef.current?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' })
  }, [highlighted])

  useEffect(() => {
    if (!editTitle) return
    titleRef.current?.focus()
    titleRef.current?.select()
    onEditTitleStarted()
  }, [editTitle, onEditTitleStarted])

  /** Keys on the task cell itself: Enter → details, F2 → edit the title, Shift+F10 → row menu. */
  const handleTaskKeyDown = (event: KeyboardEvent<HTMLTableCellElement>) => {
    if (event.target !== event.currentTarget) return
    if (event.key === 'Enter') {
      event.preventDefault()
      onSelect(task.id)
    } else if (event.key === 'F2') {
      event.preventDefault()
      const field = titleRef.current
      field?.focus()
      field?.setSelectionRange(field.value.length, field.value.length)
    } else if ((event.key === 'F10' && event.shiftKey) || event.key === 'ContextMenu') {
      event.preventDefault()
      // The menu opens at its button at the end of the row; bring that into view first (the
      // task cell stays visible, it is sticky).
      rowRef.current?.lastElementChild?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
      menuFromKeyboard.current = true
      setMenuOpen(true)
    }
  }

  return (
    <tr
      ref={setRowRef}
      data-task-id={task.id}
      data-selected={selected}
      // A click on the row does not open the details – only the button ▣ (or the row menu, Enter) does.
      className={cn('group/row', isDragging && 'relative z-20')}
      style={{
        transform: CSS.Translate.toString(transform),
        transition,
        // The dragged row stays translucent so the insertion line underneath remains visible.
        opacity: isDragging ? 0.75 : undefined,
        filter: isDragging ? 'drop-shadow(0 8px 14px rgb(0 0 0 / 0.22))' : undefined,
      }}
    >
      <th
        ref={taskCellRef}
        scope="row"
        tabIndex={-1}
        data-grid-cell="task"
        onKeyDown={handleTaskKeyDown}
        className={cn(
          cellClass,
          'sticky left-0 z-10 scroll-mt-24 scroll-mb-2 border-r pl-2 text-left font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring/70 focus-visible:ring-inset',
          dense ? 'pr-2' : 'pr-3',
          compact ? 'py-1' : 'py-2',
          highlighted && 'animate-row-flash',
          showStatus && statusStyle(statuses, task.status).stripe,
          lineClass,
        )}
      >
        <div className="flex items-center gap-1.5">
          <button
            ref={setActivatorNodeRef}
            type="button"
            {...attributes}
            {...listeners}
            tabIndex={-1}
            disabled={!sortable}
            aria-label={`„${task.title}“ verschieben`}
            title={sortable ? 'Zum Sortieren ziehen' : 'Sortieren ist nur ohne Suche und Filter möglich'}
            className="ml-0.5 flex size-6 shrink-0 cursor-grab touch-none items-center justify-center rounded text-muted-foreground/60 outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent"
          >
            <GripVerticalIcon className="size-4" aria-hidden />
          </button>
          <div className="flex min-w-0 flex-1 items-center gap-2">
            {compact ? (
              // Full title and Ergebnis as tooltip, since the line may be cut off.
              <div
                className="flex min-w-0 flex-1 items-center gap-2"
                title={[task.title, task.outcome].filter(Boolean).join('\n')}
              >
                {showStatus ? (
                  <StatusMenu title={task.title} status={task.status} statuses={statuses} onChange={setStatus} dotOnly />
                ) : (
                  // Keeps the titles aligned.
                  <span className="size-4 shrink-0" aria-hidden />
                )}
                <span className={cn(TASK_NUMBER, 'w-8 shrink-0')}>{number}</span>
                <InlineText
                  ref={titleRef}
                  value={task.title}
                  required
                  clamp
                  tabIndex={-1}
                  onDone={focusTaskCell}
                  label={`Bezeichnung von „${task.title}“`}
                  onCommit={(title) => onUpdateTask(task.id, { title })}
                  className="text-sm leading-snug text-foreground"
                />
              </div>
            ) : (
              // The number has its own column; status, title and Ergebnis share the second one.
              <div className={cn('grid min-w-0 flex-1 items-baseline', dense ? 'grid-cols-[2.25rem_minmax(0,1fr)]' : 'grid-cols-[2.5rem_minmax(0,1fr)]')}>
                {showStatus && (
                  <div className="col-start-2 mb-1 max-w-full">
                    <StatusMenu title={task.title} status={task.status} statuses={statuses} onChange={setStatus} />
                  </div>
                )}
                <span className={cn(TASK_NUMBER, 'col-start-1')}>{number}</span>
                <div className="col-start-2 min-w-0">
                  <InlineText
                    ref={titleRef}
                    value={task.title}
                    required
                    tabIndex={-1}
                    onDone={focusTaskCell}
                    label={`Bezeichnung von „${task.title}“`}
                    onCommit={(title) => onUpdateTask(task.id, { title })}
                    className="text-sm leading-snug text-foreground"
                  />
                </div>
                <div className="col-start-2 mt-0.5 w-full">
                  <InlineText
                    value={task.outcome ?? ''}
                    multiline
                    tabIndex={-1}
                    onDone={focusTaskCell}
                    label={`Ergebnis von „${task.title}“`}
                    placeholder="Ergebnis hinzufügen …"
                    onCommit={(outcome) => onUpdateTask(task.id, { outcome })}
                    className="text-xs leading-snug text-muted-foreground"
                    // An empty outcome stays invisible until the row is hovered, selected or the field focused.
                    fieldClassName={
                      task.outcome
                        ? undefined
                        : 'placeholder:opacity-0 group-hover/row:placeholder:opacity-100 group-data-[selected=true]/row:placeholder:opacity-100 focus:placeholder:opacity-100'
                    }
                  />
                </div>
              </div>
            )}
            {issues.length > 0 && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <TriangleAlertIcon className="size-4 shrink-0 text-amber-500" aria-label={issueText} role="img" />
                </TooltipTrigger>
                <TooltipContent>
                  <div className="flex flex-col">
                    {issues.map((issue) => (
                      <p key={issue.kind}>{describeTaskIssue(issue)}</p>
                    ))}
                  </div>
                </TooltipContent>
              </Tooltip>
            )}
            {/* The way to the details; shown while the row is hovered (always on touch screens). */}
            <Button
              variant="ghost"
              size="icon-sm"
              className="shrink-0 text-muted-foreground/70 opacity-0 group-hover/row:opacity-100 hover:text-foreground pointer-coarse:opacity-100"
              aria-label={`Details zu „${task.title}“`}
              title="Details öffnen"
              tabIndex={-1}
              onClick={() => onSelect(task.id)}
            >
              <PanelRightOpenIcon />
            </Button>
          </div>
        </div>
      </th>
      {roles.map((role, index) => (
        <td
          key={role.id}
          data-col={index}
          className={cn(cellClass, 'text-center', dense ? 'px-0.5' : 'px-1.5', compact ? 'py-0.5' : 'py-2', highlighted && 'animate-row-flash', lineClass)}
        >
          <RaciCell
            inGrid
            className={dense ? 'min-w-10 h-10' : undefined}
            value={task.assignments[role.id] ?? ''}
            label={`${role.id} für „${task.title}“`}
            roleLabel={`${role.name} (${role.id})`}
            onChange={(value) => onAssign(task.id, role.id, value)}
            onSetState={(value, decision) => onSetCell(task.id, role.id, value, decision)}
            decision={task.decisionAuthority === role.id}
            decisionHolder={task.decisionAuthority ?? null}
            onToggleDecision={() => onToggleDecision(task.id, role.id)}
          />
        </td>
      ))}
      <td
        className={cn(cellClass, 'px-1 text-center', compact ? 'py-0.5' : 'py-2', highlighted && 'animate-row-flash', lineClass)}
      >
        <RowMenu
          task={task}
          sectionId={sectionId}
          sections={sections}
          statuses={statuses}
          onSetStatus={setStatus}
          onSelect={onSelect}
          onRename={() => {
            menuFromKeyboard.current = false
            titleRef.current?.focus()
            titleRef.current?.select()
          }}
          open={menuOpen}
          onOpenChange={setMenuOpen}
          returnFocus={() => {
            // Opened from the task cell (Shift+F10): back there, not to the menu button.
            if (!menuFromKeyboard.current) return false
            menuFromKeyboard.current = false
            focusTaskCell()
            return true
          }}
          onDuplicate={onDuplicate}
          onDelete={onDelete}
          onMove={onMove}
        />
      </td>
    </tr>
  )
})

function RowMenu({
  task,
  sectionId,
  sections,
  statuses,
  onSetStatus,
  onSelect,
  onRename,
  onDuplicate,
  onDelete,
  onMove,
  open,
  onOpenChange,
  returnFocus,
}: Pick<RaciRowProps, 'task' | 'sectionId' | 'sections' | 'statuses' | 'onSelect' | 'onDuplicate' | 'onDelete' | 'onMove'> & {
  onSetStatus: (status: string) => void
  /** Puts the caret into the row's title. */
  onRename: () => void
  /** Open state, also set from the task cell (Shift+F10). */
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Puts the focus somewhere else after closing; `true` if it did. */
  returnFocus: () => boolean
}) {
  // Mounted on first use (also when opened from the keyboard) and kept afterwards.
  const [mounted, setMounted] = useState(false)
  if (open && !mounted) setMounted(true)
  const renameRequested = useRef(false)
  const label = `Aktionen für „${task.title}“`
  const trigger = (props: ComponentProps<typeof Button> = {}) => (
    <Button variant="ghost" size="icon-sm" className="text-muted-foreground" aria-label={label} tabIndex={-1} {...props}>
      <MoreVerticalIcon />
    </Button>
  )

  if (!mounted) {
    return trigger({
      'aria-haspopup': 'menu',
      'aria-expanded': false,
      ...lazyTriggerHandlers(() => onOpenChange(true)),
    })
  }

  return (
    <DropdownMenu open={open} onOpenChange={onOpenChange}>
      <DropdownMenuTrigger asChild>{trigger()}</DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-56"
        onCloseAutoFocus={(event) => {
          // Focus the title only once the menu's focus trap is gone, so the field keeps focus.
          if (renameRequested.current) {
            renameRequested.current = false
            event.preventDefault()
            onRename()
          } else if (returnFocus()) {
            event.preventDefault()
          }
        }}
      >
        <DropdownMenuItem onSelect={() => (renameRequested.current = true)}>
          <PencilIcon /> Umbenennen
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => onSelect(task.id)}>
          <PanelRightOpenIcon /> Details anzeigen
        </DropdownMenuItem>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <CircleDotIcon /> Status
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="w-56">
            <StatusOptions status={task.status} statuses={statuses} onChange={onSetStatus} />
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuItem onSelect={() => onDuplicate(task.id)}>
          <CopyIcon /> Duplizieren
        </DropdownMenuItem>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <FolderInputIcon /> Verschieben nach
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="w-72">
            {sections
              .filter((section) => section.id !== sectionId)
              .map((section) => (
                <DropdownMenuItem key={section.id} onSelect={() => onMove(task.id, section.id)}>
                  {section.title}
                </DropdownMenuItem>
              ))}
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={() => onDelete(task.id)}>
          <Trash2Icon /> Löschen
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** Radio items of the selectable statuses (plus the task's own, if it is not in the list). */
function StatusOptions({
  status,
  statuses,
  onChange,
}: {
  status: string
  statuses: readonly string[]
  onChange: (status: string) => void
}) {
  const options = statuses.includes(status) ? statuses : [...statuses, status]
  return (
    <DropdownMenuRadioGroup value={status} onValueChange={onChange}>
      {options.map((option) => (
        <DropdownMenuRadioItem key={option} value={option}>
          <span className={cn('size-2 shrink-0 rounded-full', statusStyle(statuses, option).dot)} aria-hidden />
          {option}
        </DropdownMenuRadioItem>
      ))}
    </DropdownMenuRadioGroup>
  )
}

/**
 * Status of a task shown above its title as a chip (only when it is not the default status); a
 * click opens a menu to change it. Like the other row menus, the Radix menu is only mounted on
 * first use.
 */
function StatusMenu({
  title,
  status,
  statuses,
  onChange,
  dotOnly = false,
}: {
  title: string
  status: string
  statuses: readonly string[]
  onChange: (status: string) => void
  /** Only the colored dot (compact rows); the status is in the tooltip. */
  dotOnly?: boolean
}) {
  const [active, setActive] = useState(false)
  const trigger = (props: ComponentProps<'button'> = {}) => (
    <button
      type="button"
      aria-label={`Status von „${title}“: ${status} – ändern`}
      tabIndex={-1}
      title={dotOnly ? `${status} – ändern` : undefined}
      className={cn(
        'cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
        dotOnly
          ? 'inline-flex size-4 shrink-0 items-center justify-center rounded'
          : cn(STATUS_CHIP, 'hover:bg-foreground/[0.1] hover:text-foreground'),
      )}
      {...props}
    >
      <span
        className={cn('shrink-0 rounded-full', dotOnly ? 'size-2' : 'size-1.5', statusStyle(statuses, status).dot)}
        aria-hidden
      />
      {!dotOnly && <span className="truncate">{status}</span>}
    </button>
  )

  return (
    <span className="max-w-full">
      {active ? (
        <DropdownMenu defaultOpen>
          <DropdownMenuTrigger asChild>{trigger()}</DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-56">
            <DropdownMenuLabel>Status</DropdownMenuLabel>
            <StatusOptions status={status} statuses={statuses} onChange={onChange} />
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        trigger({ 'aria-haspopup': 'menu', ...lazyTriggerHandlers(() => setActive(true)) })
      )}
    </span>
  )
}
