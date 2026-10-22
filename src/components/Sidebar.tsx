import { DndContext, closestCenter } from '@dnd-kit/core'
import type { DragEndEvent } from '@dnd-kit/core'
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import {
  ArrowDownIcon,
  GripVerticalIcon,
  ArrowUpIcon,
  ChevronDownIcon,
  KeyboardIcon,
  LayoutGridIcon,
  MoreVerticalIcon,
  PanelLeftCloseIcon,
  PanelLeftOpenIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  Trash2Icon,
  TriangleAlertIcon,
  XIcon,
} from 'lucide-react'
import { useEffect, useRef } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { usePersistentFlag } from '@/hooks/use-persistent-flag'
import { cn } from '@/lib/utils'
import { ResponsibilityBadge, ValueBadges } from './RaciCell'
import { ASSIGNMENT_RULES, COMBINATIONS, LETTER_TEXTS } from './raci-styles'
import type { SectionOption } from './RaciRow'
import { SectionIcon } from './SectionIcon'
import { sortableAccessibility, useSortableSensors, verticalOnly } from './sortable'

interface SidebarProps {
  sections: readonly SectionOption[]
  countsBySection: Readonly<Record<string, number>>
  /** Incomplete tasks per Themenbereich (all of its tasks, regardless of search and filters). */
  incompleteBySection: Readonly<Record<string, number>>
  totalCount: number
  selectedSectionId: string | null
  onSelectSection: (sectionId: string | null) => void
  query: string
  onQueryChange: (query: string) => void
  onAddSection: () => void
  onEditSection: (sectionId: string) => void
  onMoveSection: (sectionId: string, delta: -1 | 1) => void
  onDeleteSection: (sectionId: string) => void
  /** Drag and drop: puts a Themenbereich at a new position. */
  onPlaceSection: (sectionId: string, index: number) => void
  /** Desktop only: narrow icon bar instead of the full sidebar. */
  collapsed?: boolean
  onCollapsedChange?: (collapsed: boolean) => void
}

export function Sidebar({
  sections,
  countsBySection,
  incompleteBySection,
  totalCount,
  selectedSectionId,
  onSelectSection,
  query,
  onQueryChange,
  onAddSection,
  onEditSection,
  onMoveSection,
  onDeleteSection,
  onPlaceSection,
  collapsed = false,
  onCollapsedChange,
}: SidebarProps) {
  const searchRef = useRef<HTMLInputElement>(null)
  const sensors = useSortableSensors()
  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || over.id === active.id) return
    onPlaceSection(String(active.id), sections.findIndex((section) => section.id === over.id))
  }
  const focusSearchOnExpand = useRef(false)

  useEffect(() => {
    if (!collapsed && focusSearchOnExpand.current) {
      focusSearchOnExpand.current = false
      searchRef.current?.focus()
    }
  }, [collapsed])

  if (collapsed) {
    return (
      <SidebarRail
        sections={sections}
        countsBySection={countsBySection}
        totalCount={totalCount}
        selectedSectionId={selectedSectionId}
        onSelectSection={onSelectSection}
        searchActive={query.trim() !== ''}
        onSearch={() => {
          focusSearchOnExpand.current = true
          onCollapsedChange?.(false)
        }}
        onExpand={() => onCollapsedChange?.(false)}
        onAddSection={onAddSection}
      />
    )
  }

  return (
    <div className="flex h-full flex-col gap-5 overflow-y-auto p-4">
      <div className="flex items-center gap-1.5">
        <div className="relative min-w-0 flex-1">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            ref={searchRef}
            type="search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            onKeyDown={(event) => event.key === 'Escape' && onQueryChange('')}
            placeholder="Suche"
            aria-label="Aufgaben durchsuchen"
            className="h-10 bg-background pr-9 pl-9 shadow-xs [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              onClick={() => onQueryChange('')}
              aria-label="Suche löschen"
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <XIcon className="size-4" />
            </button>
          )}
        </div>
        {onCollapsedChange && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="shrink-0 text-muted-foreground"
                aria-label="Seitenleiste einklappen"
                onClick={() => onCollapsedChange(true)}
              >
                <PanelLeftCloseIcon />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right">Seitenleiste einklappen</TooltipContent>
          </Tooltip>
        )}
      </div>

      <nav aria-label="Themenbereiche" className="flex flex-col gap-1">
        <h2 className="mb-1 px-3 text-sm font-medium text-muted-foreground">Themenbereiche</h2>
        <NavItem
          label="Alle Aufgaben"
          count={totalCount}
          active={selectedSectionId === null}
          onClick={() => onSelectSection(null)}
          icon={<LayoutGridIcon aria-hidden className="size-[18px]" />}
        />
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          modifiers={[verticalOnly]}
          accessibility={sortableAccessibility}
          onDragEnd={handleDragEnd}
        >
          <SortableContext items={sections.map((section) => section.id)} strategy={verticalListSortingStrategy}>
            {sections.map((section, index) => (
              <SortableNavItem
                key={section.id}
                id={section.id}
                label={section.title}
                count={countsBySection[section.id] ?? 0}
                incomplete={incompleteBySection[section.id] ?? 0}
                active={selectedSectionId === section.id}
                onClick={() => onSelectSection(section.id)}
                icon={<SectionIcon icon={section.icon} className="size-[18px]" />}
                menu={
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        aria-label={`Aktionen für Themenbereich „${section.title}“`}
                        className="text-muted-foreground opacity-0 group-focus-within/nav:opacity-100 group-hover/nav:opacity-100 data-[state=open]:opacity-100 pointer-coarse:opacity-100"
                      >
                        <MoreVerticalIcon />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" side="right" className="w-52">
                      <DropdownMenuItem onSelect={() => onEditSection(section.id)}>
                        <PencilIcon /> Bearbeiten…
                      </DropdownMenuItem>
                      <DropdownMenuItem disabled={index === 0} onSelect={() => onMoveSection(section.id, -1)}>
                        <ArrowUpIcon /> Nach oben
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        disabled={index === sections.length - 1}
                        onSelect={() => onMoveSection(section.id, 1)}
                      >
                        <ArrowDownIcon /> Nach unten
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem variant="destructive" onSelect={() => onDeleteSection(section.id)}>
                        <Trash2Icon /> Löschen…
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                }
              />
            ))}
          </SortableContext>
        </DndContext>
        <Button
          variant="ghost"
          onClick={onAddSection}
          className="mt-1 justify-start gap-3 border border-dashed px-3 text-muted-foreground hover:text-foreground"
        >
          <PlusIcon className="size-[18px]" /> Neuer Themenbereich
        </Button>
      </nav>

      <div className="mt-auto">
        <Legend />
      </div>
    </div>
  )
}

const em = 'font-semibold text-foreground/85'

/** Legend of the letters, collapsed to a row of badges until opened (remembered per browser). */
function Legend() {
  const [open, setOpen] = usePersistentFlag('raci-editor/ui/legend-open')
  return (
    <section aria-label="Legende" className="rounded-lg border bg-card/70">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls="sidebar-legend"
        className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Legende</span>
        <span aria-hidden className={cn('flex flex-1 justify-end gap-0.5', open && 'invisible')}>
          {LETTER_TEXTS.map(({ letter }) => (
            <ResponsibilityBadge key={letter} letter={letter} />
          ))}
        </span>
        <ChevronDownIcon
          aria-hidden
          className={cn('size-4 shrink-0 text-muted-foreground transition-transform', open && 'rotate-180')}
        />
      </button>
      {open && (
        <div id="sidebar-legend" className="border-t px-3 pt-2 pb-3">
          <ul className="flex flex-col gap-2 text-xs">
            {LETTER_TEXTS.map(({ letter, label, text }) => (
              <li key={letter} className="flex items-start gap-2">
                <span className="flex w-5 shrink-0 justify-center">
                  <ResponsibilityBadge letter={letter} />
                </span>
                <span className="leading-tight">
                  <span className="font-medium text-foreground/85">{label}</span>
                  <span className="block text-[11px] text-muted-foreground">{text}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 border-t pt-2 text-[11px] leading-snug text-muted-foreground">
            <span className={em}>Zuordnungsregeln:</span>{' '}
            {/* The letters in the text are set in bold. */}
            {ASSIGNMENT_RULES.split(/\b([VAEBI])\b/).map((part, index) =>
              index % 2 === 1 ? (
                <b key={index} className={em}>
                  {part}
                </b>
              ) : (
                part
              ),
            )}
          </p>
          <h3 className="mt-3 border-t pt-2 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
            Kombinationen
          </h3>
          <ul className="mt-1.5 flex flex-col gap-2 text-xs">
            {COMBINATIONS.map((combination) => (
              <li key={combination.letters.join('')} className="leading-tight">
                <span className="flex items-center gap-2">
                  <span className="flex w-[4.25rem] shrink-0">
                    <ValueBadges
                      value={combination.letters.filter((letter) => letter !== 'E').join('/')}
                      decision={combination.letters.includes('E')}
                    />
                  </span>
                  <span className="text-[11px] text-muted-foreground">{combination.text}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 flex gap-1.5 border-t pt-2 text-[11px] leading-snug text-muted-foreground">
            <KeyboardIcon className="mt-px size-3.5 shrink-0" aria-hidden />
            <span>
              Mauszeiger auf eine Zelle (oder mit den Pfeiltasten hin) und <Kbd>V</Kbd> <Kbd>A</Kbd> <Kbd>B</Kbd>{' '}
              <Kbd>I</Kbd> drücken, <Kbd>V</Kbd>+<Kbd>A</Kbd> schnell nacheinander für V/A, <Kbd>-</Kbd> leert,{' '}
              <Kbd>E</Kbd> schaltet die Entscheidungsbefugnis um. <Kbd>Enter</Kbd> öffnet das Menü der Zelle, auf
              der Aufgabe die Details; <Kbd>F2</Kbd> benennt um.
            </span>
          </p>
        </div>
      )}
    </section>
  )
}

interface NavItemProps {
  label: string
  count: number
  /** Incomplete tasks, shown as ⚠ with their number. */
  incomplete?: number
  active: boolean
  onClick: () => void
  icon: ReactNode
  /**
   * Optional actions menu (not inside the button). It appears on hover in place of the count, so
   * long names keep their width.
   */
  menu?: ReactNode
  /** Drag and drop bindings; the icon then doubles as the drag handle (shown as grip on hover). */
  drag?: {
    attachItem: (element: HTMLElement | null) => void
    attachHandle: (element: HTMLElement | null) => void
    handleProps: Record<string, unknown>
    style: CSSProperties
    isDragging: boolean
  }
}

function SortableNavItem({ id, ...props }: Omit<NavItemProps, 'drag'> & { id: string }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id })
  return (
    <NavItem
      {...props}
      drag={{
        attachItem: setNodeRef,
        attachHandle: setActivatorNodeRef,
        handleProps: { ...attributes, ...listeners },
        style: { transform: CSS.Translate.toString(transform), transition },
        isDragging,
      }}
    />
  )
}

function NavItem({ label, count, incomplete = 0, active, onClick, icon, menu, drag }: NavItemProps) {
  const iconColor = active ? 'text-blue-600 dark:text-blue-400' : 'text-muted-foreground'
  const sortable = drag !== undefined
  const isDragging = drag?.isDragging ?? false
  const attachItem = drag?.attachItem
  const attachHandle = drag?.attachHandle
  const handleProps = drag?.handleProps
  return (
    <div
      ref={attachItem}
      style={drag?.style}
      className={cn(
        // Items start at the top, so icon, counts and menu stay on the first line of a long name.
        'group/nav relative flex items-start rounded-lg text-sm text-foreground/85 transition-colors',
        'hover:bg-foreground/[0.06]',
        active &&
          'bg-blue-100/70 font-medium text-blue-700 before:absolute before:inset-y-1.5 before:-left-4 before:w-1 before:rounded-r before:bg-blue-600 hover:bg-blue-100 dark:bg-blue-500/15 dark:text-blue-300 dark:before:bg-blue-500 dark:hover:bg-blue-500/20',
        isDragging && 'z-10 bg-card shadow-lg ring-1 ring-border',
      )}
    >
      {sortable && (
        <button
          ref={attachHandle}
          type="button"
          {...handleProps}
          onClick={onClick}
          aria-label={`Themenbereich „${label}“ verschieben`}
          title="Zum Sortieren ziehen"
          className="mt-1.5 ml-2.5 flex size-6 shrink-0 cursor-grab touch-none items-center justify-center rounded outline-none focus-visible:ring-2 focus-visible:ring-ring/50 active:cursor-grabbing"
        >
          <span className={cn(iconColor, 'group-focus-within/nav:hidden group-hover/nav:hidden', isDragging && 'hidden')}>
            {icon}
          </span>
          <GripVerticalIcon
            aria-hidden
            className={cn(
              'hidden size-4 text-muted-foreground group-focus-within/nav:block group-hover/nav:block',
              isDragging && 'block',
            )}
          />
        </button>
      )}
      <button
        type="button"
        onClick={onClick}
        aria-current={active ? 'page' : undefined}
        className={cn(
          'flex min-w-0 flex-1 items-start gap-3 rounded-lg py-2 pr-3 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
          sortable ? 'pl-2' : 'pl-3',
          // Touch screens always show the menu, so it gets its own space.
          menu && 'pointer-coarse:pr-9',
        )}
      >
        {!sortable && <span className={cn('shrink-0 pt-px', iconColor)}>{icon}</span>}
        <span className="min-w-0 flex-1 leading-snug break-words">{label}</span>
        {/* Counts in a column under each other, so long names keep their width. */}
        <span className="flex shrink-0 flex-col items-end gap-1">
          <span
            className={cn(
              'shrink-0 rounded-md px-2 py-0.5 text-xs tabular-nums',
              menu &&
                'group-focus-within/nav:invisible group-hover/nav:invisible group-has-[[data-state=open]]/nav:invisible pointer-coarse:visible',
              active
                ? 'bg-blue-200/60 text-blue-700 dark:bg-blue-500/25 dark:text-blue-200'
                : 'bg-foreground/[0.07] text-muted-foreground',
            )}
          >
            {count}
          </span>
          {incomplete > 0 && (
            <span
              className="flex items-center gap-0.5 text-xs text-amber-600 tabular-nums dark:text-amber-400"
              title={`${incomplete} ${incomplete === 1 ? 'Aufgabe' : 'Aufgaben'} unvollständig`}
            >
              <TriangleAlertIcon className="size-3.5" aria-hidden />
              {incomplete}
              <span className="sr-only"> unvollständig</span>
            </span>
          )}
        </span>
      </button>
      {menu && <div className="absolute top-1.5 right-1.5">{menu}</div>}
    </div>
  )
}

function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="rounded border bg-background px-1 font-sans text-[10px] font-semibold text-foreground/80">
      {children}
    </kbd>
  )
}

/** Collapsed sidebar: icons only, with tooltips; keeps navigation available. */
function SidebarRail({
  sections,
  countsBySection,
  totalCount,
  selectedSectionId,
  onSelectSection,
  searchActive,
  onSearch,
  onExpand,
  onAddSection,
}: Pick<SidebarProps, 'sections' | 'countsBySection' | 'totalCount' | 'selectedSectionId' | 'onSelectSection' | 'onAddSection'> & {
  searchActive: boolean
  onSearch: () => void
  onExpand: () => void
}) {
  return (
    <div className="flex h-full flex-col items-center gap-1 overflow-y-auto px-2 py-4">
      <RailButton label="Seitenleiste ausklappen" onClick={onExpand}>
        <PanelLeftOpenIcon className="size-[18px]" />
      </RailButton>
      <RailButton label={searchActive ? 'Suche (aktiv)' : 'Suche'} onClick={onSearch} active={searchActive}>
        <SearchIcon className="size-[18px]" />
      </RailButton>
      <div className="my-2 h-px w-8 bg-border" />
      <nav aria-label="Themenbereiche" className="flex flex-col items-center gap-1">
        <RailButton
          label={`Alle Aufgaben (${totalCount})`}
          active={selectedSectionId === null}
          onClick={() => onSelectSection(null)}
        >
          <LayoutGridIcon className="size-[18px]" />
        </RailButton>
        {sections.map((section) => (
          <RailButton
            key={section.id}
            label={`${section.title} (${countsBySection[section.id] ?? 0})`}
            active={selectedSectionId === section.id}
            onClick={() => onSelectSection(section.id)}
          >
            {section.icon ? (
              <SectionIcon icon={section.icon} className="size-[18px]" />
            ) : (
              <span className="text-xs font-semibold tracking-tight">{initials(section.title)}</span>
            )}
          </RailButton>
        ))}
        <RailButton label="Neuer Themenbereich" onClick={onAddSection} dashed>
          <PlusIcon className="size-[18px]" />
        </RailButton>
      </nav>
    </div>
  )
}

function RailButton({
  label,
  onClick,
  active = false,
  dashed = false,
  children,
}: {
  label: string
  onClick: () => void
  active?: boolean
  dashed?: boolean
  children: ReactNode
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={label}
          aria-current={active ? 'page' : undefined}
          onClick={onClick}
          className={cn(
            'relative flex size-10 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors outline-none',
            'hover:bg-foreground/[0.06] hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50',
            dashed && 'border border-dashed',
            active &&
              'bg-blue-100/70 text-blue-700 before:absolute before:inset-y-2 before:-left-2 before:w-1 before:rounded-r before:bg-blue-600 hover:bg-blue-100 hover:text-blue-700 dark:bg-blue-500/15 dark:text-blue-300 dark:before:bg-blue-500 dark:hover:bg-blue-500/20',
          )}
        >
          {children}
        </button>
      </TooltipTrigger>
      <TooltipContent side="right">{label}</TooltipContent>
    </Tooltip>
  )
}

const MINOR_WORDS = new Set(['und', 'oder', 'für', 'der', 'die', 'das', 'des', 'den', 'dem', 'von', 'mit', 'im', 'in', 'zur', 'zum', 'am'])

/** Up to two initials of a title, e.g. "Recht und Datenschutz" → "RD". */
function initials(title: string): string {
  const words = title
    .split(/[\s,;:/–-]+/)
    .filter((word) => word && !MINOR_WORDS.has(word.toLocaleLowerCase('de')))
  return words
    .slice(0, 2)
    .map((word) => word[0]!.toLocaleUpperCase('de'))
    .join('')
}
