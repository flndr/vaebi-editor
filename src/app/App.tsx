import { ChevronRightIcon, PlusIcon, SearchIcon, XIcon } from 'lucide-react'
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { AppHeader } from '@/components/AppHeader'
import { AppMenuSheet } from '@/components/AppMenuSheet'
import { RaciTable } from '@/components/RaciTable'
import type { SectionOption } from '@/components/RaciRow'
import { CompareView } from '@/components/CompareView'
import { PrintDialog } from '@/components/PrintDialog'
import { RoleFilter } from '@/components/RoleFilter'
import { RolePage } from '@/components/RolePage'
import { RolesView } from '@/components/RolesView'
import { Sidebar } from '@/components/Sidebar'
import { DocsContentMenu, DocsModeSwitch, DocsView } from '@/components/DocsView'
import { StackedRows } from '@/components/StackedRows'
import { StatusFilter } from '@/components/StatusFilter'
import { StructureDialogs } from '@/components/StructureDialogs'
import type { StructureDialog } from '@/components/StructureDialogs'
import { TaskDetailsPanel } from '@/components/TaskDetailsPanel'
import { ValidationSummary } from '@/components/ValidationSummary'
import { ViewTabBar } from '@/components/ViewSwitch'
import type { MainView } from '@/components/ViewSwitch'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { NO_ACCOUNTABLE, NO_DECISION, filterTasks, matchesQuery } from '@/features/raci/raci.filter'
import type { TaskShowFilter } from '@/features/raci/raci.filter'
import { LETTER_CHANGES } from '@/features/raci/raci.migrate'
import { findTask } from '@/features/raci/raci.operations'
import { NEW_TASK_TITLE } from '@/features/raci/raci.operations'
import { computeRoleStats } from '@/features/raci/raci.roles'
import type { RaciDocument } from '@/features/raci/raci.types'
import { taskNumber } from '@/features/raci/raci.numbering'
import { countIncompleteBySection, isAccountable, summarizeAccountability } from '@/features/raci/raci.validation'
import { getDefaultTaskStatus, getTaskStatuses } from '@/features/raci/raci.workflow'
import { useLayout } from '@/hooks/use-layout'
import { useMediaQuery } from '@/hooks/use-media-query'
import { usePersistentFlag } from '@/hooks/use-persistent-flag'
import { usePersistentList } from '@/hooks/use-persistent-list'
import { useTheme } from '@/hooks/use-theme'
import { useRaciCellShortcuts } from '@/components/raci-shortcuts'
import { APP_NAME } from '@/lib/app-name'
import { cn } from '@/lib/utils'
import { useRaciEditor } from './useRaciEditor'

const HIGHLIGHT_MS = 1600

/** Section ID, title and icon rarely change; keep the list stable across task edits (memoized rows). */
function useSectionOptions(doc: RaciDocument): SectionOption[] {
  const key = JSON.stringify(doc.sections.map(({ id, title, icon }) => ({ id, title, icon })))
  return useMemo(() => JSON.parse(key) as SectionOption[], [key])
}

export function App() {
  const { doc, saveState, loadNotice, actions } = useRaciEditor()
  useRaciCellShortcuts()

  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const deferredQuery = useDeferredValue(query)
  const [searchOpen, setSearchOpen] = useState(false)
  const [show, setShow] = useState<TaskShowFilter>('all')
  const [statusFilter, setStatusFilter] = useState<string[]>([])
  const [decisionFilter, setDecisionFilter] = useState<string[]>([])
  const [accountableFilter, setAccountableFilter] = useState<string[]>([])
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null)
  const [view, setView] = useState<MainView>('tasks')
  const [printOpen, setPrintOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [selectedRoleId, setSelectedRoleId] = useState<string | null>(null)
  const [highlightedTaskId, setHighlightedTaskId] = useState<string | null>(null)
  /** A new row whose title field takes the focus once (see RaciRow `editTitle`). */
  const [editTitleTaskId, setEditTitleTaskId] = useState<string | null>(null)
  const [deleteCandidateId, setDeleteCandidateId] = useState<string | null>(null)
  const [navigationOpen, setNavigationOpen] = useState(false)
  const [dialog, setDialog] = useState<StructureDialog | null>(null)
  const [sidebarCollapsed, setSidebarCollapsed] = usePersistentFlag('raci-editor/ui/sidebar-collapsed')
  const [compactRows, setCompactRows] = usePersistentFlag('raci-editor/ui/compact-rows')
  const [docsMarkup, setDocsMarkup] = usePersistentFlag('raci-editor/ui/docs-markup')
  // Parts of the Confluence page; by default one block per task (the original export).
  const [docsMatrix, setDocsMatrix] = usePersistentFlag('raci-editor/ui/docs-matrix', false)
  const [docsTasks, setDocsTasks] = usePersistentFlag('raci-editor/ui/docs-tasks', true)
  const [docsRoles, setDocsRoles] = usePersistentFlag('raci-editor/ui/docs-roles', false)
  const docsContent = useMemo(() => ({ matrix: docsMatrix, tasks: docsTasks, roles: docsRoles }), [docsMatrix, docsTasks, docsRoles])
  const [collapsedList, setCollapsedList] = usePersistentList('raci-editor/ui/collapsed-sections')
  const collapsedSectionIds = useMemo(() => new Set(collapsedList), [collapsedList])
  const theme = useTheme()
  const highlightTimer = useRef<number | undefined>(undefined)
  const searchRef = useRef<HTMLInputElement>(null)

  // Phone (< 768 px): stacked rows, sheets from below. Tablet (< 1280 px): denser table, sheets from
  // the right. Desktop: the panels side by side.
  const layout = useLayout()
  const isPhone = layout === 'phone'
  const isDesktop = layout === 'desktop'
  // Tablets: the sidebar is a rail in portrait and open in landscape, until the user changes it.
  const isLandscape = useMediaQuery('(min-width: 1024px)')
  const [railCollapsed, setRailCollapsed] = useState<boolean | null>(null)
  const sidebarIsCollapsed = isDesktop ? sidebarCollapsed : (railCollapsed ?? !isLandscape)

  useEffect(() => {
    if (loadNotice === 'invalid-storage') {
      toast.warning('Lokal gespeicherte Daten waren ungültig', {
        id: 'load-notice',
        description: 'Es wurde eine neue leere Matrix angelegt.',
      })
    } else if (loadNotice === 'migrated') {
      toast.info('Kürzel auf V, A, B umgestellt', {
        id: 'load-notice',
        description: `Die gespeicherten Zuordnungen wurden unverändert übernommen (${LETTER_CHANGES}).`,
        duration: 10000,
      })
    }
  }, [loadNotice])

  useEffect(() => {
    document.title = doc.title ? `${doc.title} – ${APP_NAME}` : APP_NAME
  }, [doc.title])

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus()
  }, [searchOpen])

  const sections = useSectionOptions(doc)
  const activeSection = doc.sections.find((section) => section.id === selectedSectionId)
  const activeSectionId = activeSection?.id ?? null

  const statuses = getTaskStatuses(doc)
  const defaultStatus = getDefaultTaskStatus(doc)
  // Statuses to filter by: the configured list plus statuses that only occur in tasks (e.g. imported).
  const statusOptions = useMemo(() => {
    const extra = new Set(doc.sections.flatMap((s) => s.tasks.map((t) => t.status)).filter((st) => !statuses.includes(st)))
    return [...statuses, ...extra]
  }, [statuses, doc.sections])
  const activeStatusFilter = useMemo(
    () => statusOptions.filter((status) => statusFilter.includes(status)),
    [statusOptions, statusFilter],
  )

  // Only roles that still exist (and "none") stay selected, e.g. after deleting a role.
  const activeDecisionFilter = useMemo(
    () => decisionFilter.filter((key) => key === NO_DECISION || doc.roles.some((role) => role.id === key)),
    [decisionFilter, doc.roles],
  )
  const activeAccountableFilter = useMemo(
    () => accountableFilter.filter((key) => key === NO_ACCOUNTABLE || doc.roles.some((role) => role.id === key)),
    [accountableFilter, doc.roles],
  )

  const filterResult = useMemo(
    () =>
      filterTasks(doc, {
        sectionId: activeSectionId,
        query: deferredQuery,
        show,
        statuses: activeStatusFilter,
        decisions: activeDecisionFilter,
        accountables: activeAccountableFilter,
      }),
    [doc, activeSectionId, deferredQuery, show, activeStatusFilter, activeDecisionFilter, activeAccountableFilter],
  )
  const scopeTasks = useMemo(
    () => (activeSection ? activeSection.tasks : doc.sections.flatMap((section) => section.tasks)),
    [activeSection, doc.sections],
  )
  const summary = useMemo(() => summarizeAccountability(scopeTasks, doc.roles), [scopeTasks, doc.roles])
  const incompleteBySection = useMemo(
    () => countIncompleteBySection(doc.sections, doc.roles),
    [doc.sections, doc.roles],
  )
  // The role bars and the role overview follow the selected Themenbereich, not the task filters.
  const roleStats = useMemo(() => computeRoleStats(scopeTasks, doc.roles), [scopeTasks, doc.roles])
  const scopeSections = useMemo(() => (activeSection ? [activeSection] : doc.sections), [activeSection, doc.sections])
  const visibleCount = filterResult.groups.reduce((sum, group) => sum + group.tasks.length, 0)
  const hasActiveFilters =
    query.trim() !== '' ||
    show !== 'all' ||
    activeStatusFilter.length > 0 ||
    activeDecisionFilter.length > 0 ||
    activeAccountableFilter.length > 0

  const selected = view === 'tasks' && selectedTaskId ? findTask(doc, selectedTaskId) : undefined
  const selectedRole = view === 'roles' ? doc.roles.find((role) => role.id === selectedRoleId) : undefined
  const selectedRoleStats = selectedRole ? roleStats[selectedRole.id] : undefined
  const hasSections = doc.sections.length > 0
  const openDialog = useCallback((next: StructureDialog) => setDialog(next), [])

  /** Highlights a task (after creating, moving, jumping to it); a folded Themenbereich unfolds. */
  const flash = useCallback((taskId: string) => {
    const sectionId = findTask(actions.getDocument(), taskId)?.section.id
    if (sectionId) {
      setCollapsedList((current) => (current.includes(sectionId) ? current.filter((id) => id !== sectionId) : current))
    }
    window.clearTimeout(highlightTimer.current)
    setHighlightedTaskId(taskId)
    highlightTimer.current = window.setTimeout(() => setHighlightedTaskId(null), HIGHLIGHT_MS)
  }, [actions, setCollapsedList])

  const toggleSection = useCallback(
    (sectionId: string) =>
      setCollapsedList((current) =>
        current.includes(sectionId) ? current.filter((id) => id !== sectionId) : [...current, sectionId],
      ),
    [setCollapsedList],
  )

  const resetFilters = () => {
    setQuery('')
    setShow('all')
    setStatusFilter([])
    setDecisionFilter([])
    setAccountableFilter([])
  }

  const resetView = () => {
    setSelectedSectionId(null)
    resetFilters()
    setSelectedTaskId(null)
    setView('tasks')
    setSelectedRoleId(null)
  }

  // --- Role overview ---

  /**
   * "Rollen" always shows the list of roles (also when clicked again on a role page). The task
   * selection belongs to the matrix, so it ends when leaving it.
   */
  const changeView = useCallback((next: MainView) => {
    setView(next)
    if (next !== 'tasks') setSelectedTaskId(null)
    if (next === 'roles') setSelectedRoleId(null)
  }, [])

  const handleShowRole = useCallback(
    (roleId: string) => {
      changeView('roles')
      setSelectedRoleId(roleId)
    },
    [changeView],
  )

  /**
   * From the role page to the task in the matrix: shown and highlighted (filters that would hide
   * it are cleared); the details stay closed.
   */
  const handleOpenTask = (taskId: string) => {
    setView('tasks')
    if (hasActiveFilters) resetFilters()
    flash(taskId)
  }

  /** The search finds tasks, so typing shows the matrix. */
  const handleQueryChange = (next: string) => {
    setQuery(next)
    if (next.trim() !== '') setView('tasks')
  }

  // --- Row callbacks (stable, so memoized rows only re-render when their task changes) ---

  const handleSelect = useCallback((taskId: string) => setSelectedTaskId(taskId), [])
  const handleCloseDetails = useCallback(() => setSelectedTaskId(null), [])
  const handleDuplicate = useCallback(
    (taskId: string) => {
      const copy = actions.duplicateTask(taskId)
      if (!copy) return
      // The copy gets the default status; keep it visible.
      setStatusFilter((current) => (current.length > 0 && !current.includes(copy.status) ? [] : current))
      const copyDecision = copy.decisionAuthority ?? NO_DECISION
      setDecisionFilter((current) => (current.length > 0 && !current.includes(copyDecision) ? [] : current))
      // The copy has the same V as the original, but it may have been duplicated from the details.
      const copyAccountable = actions
        .getDocument()
        .roles.filter((role) => isAccountable(copy.assignments[role.id]))
        .map((role) => role.id)
      const copyKeys = copyAccountable.length > 0 ? copyAccountable : [NO_ACCOUNTABLE]
      setAccountableFilter((current) =>
        current.length > 0 && !copyKeys.some((key) => current.includes(key)) ? [] : current,
      )
      // Open details follow the copy; closed details stay closed.
      setSelectedTaskId((current) => (current === taskId ? copy.id : current))
      flash(copy.id)
      toast.success('Aufgabe dupliziert', { description: `${taskNumber(copy.id)} · ${copy.title}` })
    },
    [actions, flash],
  )
  const handleSetStatus = useCallback(
    (taskId: string, status: string) => actions.updateTask(taskId, { status }),
    [actions],
  )
  const handleRequestDelete = useCallback((taskId: string) => setDeleteCandidateId(taskId), [])
  const handleMove = useCallback(
    (taskId: string, sectionId: string) => {
      actions.moveTask(taskId, sectionId)
      const target = actions.getDocument().sections.find((section) => section.id === sectionId)
      toast.success(`Verschoben nach „${target?.title ?? sectionId}“`, {
        action: {
          label: 'Anzeigen',
          onClick: () => {
            setSelectedSectionId(sectionId)
            flash(taskId)
          },
        },
      })
    },
    [actions, flash],
  )

  // --- Header actions ---

  /**
   * Adds a row right away – at the end of the opened Themenbereich, in "Alle Aufgaben" of the last
   * one – and puts its title into editing, so the user only types the name. Phones have no title
   * field in the rows, so there the details open for naming the task.
   */
  const handleAddTask = () => {
    const sectionId = activeSectionId ?? doc.sections.at(-1)?.id
    if (!sectionId) return
    const task = actions.addTask({ sectionId, title: NEW_TASK_TITLE })
    if (!task) return
    // Make sure the new task is visible right away.
    changeView('tasks')
    if (!matchesQuery(task, query)) setQuery('')
    if (activeStatusFilter.length > 0 && !activeStatusFilter.includes(task.status)) setStatusFilter([])
    if (activeDecisionFilter.length > 0 && !activeDecisionFilter.includes(NO_DECISION)) setDecisionFilter([])
    // A new task has no V yet.
    if (activeAccountableFilter.length > 0 && !activeAccountableFilter.includes(NO_ACCOUNTABLE)) setAccountableFilter([])
    // Highlighted only; the details stay as they are (they open with the button ▣).
    flash(task.id)
    if (isPhone) setSelectedTaskId(task.id)
    else setEditTitleTaskId(task.id)
  }
  const clearEditTitle = useCallback(() => setEditTitleTaskId(null), [])

  const handleConfirmDelete = () => {
    const taskId = deleteCandidateId
    setDeleteCandidateId(null)
    if (!taskId) return
    const removed = actions.deleteTask(taskId)
    if (!removed) return
    if (selectedTaskId === taskId) setSelectedTaskId(null)
    toast('Aufgabe gelöscht', {
      description: removed.task.title,
      duration: 8000,
      action: {
        label: 'Rückgängig',
        onClick: () => {
          const restored = actions.undoDelete()
          if (restored) flash(restored.id)
        },
      },
    })
  }

  /** After renumbering (or undoing it): selections and folded Themenbereiche follow their new IDs. */
  const handleRenumbered = (taskIds: ReadonlyMap<string, string>, sectionIds: ReadonlyMap<string, string>) => {
    setSelectedTaskId((id) => (id && taskIds.get(id)) ?? id)
    setSelectedSectionId((id) => (id && sectionIds.get(id)) ?? id)
    setCollapsedList((ids) => ids.map((id) => sectionIds.get(id) ?? id))
    setHighlightedTaskId(null)
    setDeleteCandidateId(null)
  }

  const handleImport = (next: RaciDocument) => {
    actions.replaceDocument(next)
    resetView()
    toast.success('Import erfolgreich', { description: next.title })
  }

  const handleSelectSection = (sectionId: string | null) => {
    setSelectedSectionId(sectionId)
    setNavigationOpen(false)
  }

  const deleteCandidate = deleteCandidateId ? findTask(doc, deleteCandidateId)?.task : undefined

  const sidebar = (collapsible: boolean) => (
    <Sidebar
      collapsed={collapsible && sidebarIsCollapsed}
      onCollapsedChange={collapsible ? (isDesktop ? setSidebarCollapsed : setRailCollapsed) : undefined}
      showLegend={isDesktop}
      sections={sections}
      countsBySection={filterResult.countsBySection}
      incompleteBySection={incompleteBySection}
      totalCount={filterResult.totalCount}
      selectedSectionId={activeSectionId}
      onSelectSection={handleSelectSection}
      query={query}
      onQueryChange={handleQueryChange}
      onAddSection={() => openDialog({ kind: 'addSection' })}
      onEditSection={(sectionId) => openDialog({ kind: 'editSection', sectionId })}
      onMoveSection={actions.moveSection}
      onDeleteSection={(sectionId) => openDialog({ kind: 'deleteSection', sectionId })}
      onPlaceSection={actions.placeSection}
    />
  )

  const detailsPanel = selected && (
    <TaskDetailsPanel
      task={selected.task}
      sectionId={selected.section.id}
      sections={sections}
      roles={doc.roles}
      statuses={statuses}
      onClose={() => setSelectedTaskId(null)}
      onUpdate={actions.updateTask}
      onMove={handleMove}
      onAssign={actions.setAssignment}
      onSetDecision={actions.setDecisionAuthority}
      onSetCell={actions.setCellState}
      onDuplicate={handleDuplicate}
      onDelete={handleRequestDelete}
    />
  )

  const scopeText = activeSection
    ? `${scopeTasks.length} ${scopeTasks.length === 1 ? 'Aufgabe' : 'Aufgaben'} in „${activeSection.title}“`
    : `${scopeTasks.length} ${scopeTasks.length === 1 ? 'Aufgabe' : 'Aufgaben'} in ${doc.sections.length} Themenbereichen`

  const filters = view === 'tasks' && (scopeTasks.length > 0 || hasActiveFilters) && (
    <ValidationSummary summary={summary} show={show} onShowChange={setShow}>
      <StatusFilter
        statuses={statuses}
        options={statusOptions}
        counts={filterResult.countsByStatus}
        selected={activeStatusFilter}
        onChange={setStatusFilter}
      />
      <RoleFilter
        kind="accountable"
        roles={doc.roles}
        counts={filterResult.countsByAccountable}
        selected={activeAccountableFilter}
        onChange={setAccountableFilter}
      />
      <RoleFilter
        kind="decision"
        roles={doc.roles}
        counts={filterResult.countsByDecision}
        selected={activeDecisionFilter}
        onChange={setDecisionFilter}
      />
    </ValidationSummary>
  )

  const heading =
    view === 'compare' ? (
      <div className="min-w-0">
        <h2 className="text-xl font-semibold tracking-tight">Versionen vergleichen</h2>
        <p className="text-sm text-muted-foreground">Was hat sich zwischen zwei Ständen geändert?</p>
      </div>
    ) : view === 'docs' ? (
      <div className="min-w-0">
        <h2 className="text-xl font-semibold tracking-tight">Dokumentation</h2>
        <p className="text-sm text-muted-foreground">Confluence-Wiki-Markup · {scopeText}</p>
      </div>
    ) : view === 'roles' && selectedRole ? (
      <div className="min-w-0">
        <h2 className="flex flex-wrap items-baseline gap-x-1.5 text-xl font-semibold tracking-tight">
          <button
            type="button"
            onClick={() => setSelectedRoleId(null)}
            title="Zurück zu allen Rollen"
            className="rounded font-medium text-muted-foreground outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            Rollen
          </button>
          <ChevronRightIcon aria-hidden className="size-4 self-center text-muted-foreground" />
          <span>{selectedRole.name}</span>{' '}
          <span className="font-mono text-base font-normal text-muted-foreground">{selectedRole.id}</span>
        </h2>
        <p className="text-sm text-muted-foreground">{scopeText}</p>
      </div>
    ) : view === 'roles' ? (
      <div className="min-w-0">
        <h2 className="text-xl font-semibold tracking-tight">Rollen</h2>
        <p className="text-sm text-muted-foreground">
          {doc.roles.length} {doc.roles.length === 1 ? 'Rolle' : 'Rollen'} · {scopeText}
        </p>
      </div>
    ) : (
      <div className="min-w-0">
        <h2 className="text-xl font-semibold tracking-tight">{activeSection?.title ?? 'Alle Aufgaben'}</h2>
        <p className="text-sm text-muted-foreground">
          {hasActiveFilters
            ? `${visibleCount} von ${scopeTasks.length} Aufgaben`
            : `${scopeTasks.length} ${scopeTasks.length === 1 ? 'Aufgabe' : 'Aufgaben'}`}
          {activeSection ? '' : ` in ${doc.sections.length} Themenbereichen`}
        </p>
      </div>
    )

  const docsSwitch = view === 'docs' && (
    <div className="flex flex-wrap items-center gap-2">
      <DocsContentMenu
        content={docsContent}
        onChange={(next) => {
          setDocsMatrix(next.matrix)
          setDocsTasks(next.tasks)
          setDocsRoles(next.roles)
        }}
      />
      <DocsModeSwitch mode={docsMarkup ? 'markup' : 'preview'} onChange={(mode) => setDocsMarkup(mode === 'markup')} />
    </div>
  )

  const content =
    view === 'compare' ? (
      <CompareView current={doc} />
    ) : view === 'docs' ? (
      <DocsView doc={doc} sections={scopeSections} mode={docsMarkup ? 'markup' : 'preview'} content={docsContent} />
    ) : view === 'roles' && selectedRole && selectedRoleStats ? (
      <RolePage
        role={selectedRole}
        roles={doc.roles}
        stats={selectedRoleStats}
        sections={scopeSections}
        showSections={!activeSection}
        onSelectRole={setSelectedRoleId}
        onOpenTask={handleOpenTask}
      />
    ) : view === 'roles' ? (
      <RolesView
        roles={doc.roles}
        sections={scopeSections}
        stats={roleStats}
        onSelectRole={setSelectedRoleId}
        showSections={!activeSection}
        onAddRole={() => openDialog({ kind: 'addRole' })}
      />
    ) : isPhone ? (
      <StackedRows
        groups={filterResult.groups}
        roles={doc.roles}
        statuses={statuses}
        defaultStatus={defaultStatus}
        showGroupHeaders={activeSectionId === null}
        collapsedSectionIds={collapsedSectionIds}
        onToggleSection={toggleSection}
        canCollapse={!hasActiveFilters}
        highlightedTaskId={highlightedTaskId}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={resetFilters}
        hasSections={hasSections}
        onAddSection={() => openDialog({ kind: 'addSection' })}
        onAddTask={handleAddTask}
        onSelect={handleSelect}
        onAssign={actions.setAssignment}
        onToggleDecision={actions.toggleDecisionAuthority}
        onSetCell={actions.setCellState}
      />
    ) : (
      <RaciTable
        groups={filterResult.groups}
        roles={doc.roles}
        sections={sections}
        showGroupHeaders={activeSectionId === null}
        selectedTaskId={selectedTaskId}
        highlightedTaskId={highlightedTaskId}
        editTitleTaskId={editTitleTaskId}
        onEditTitleStarted={clearEditTitle}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={resetFilters}
        onSelect={handleSelect}
        onUpdateTask={actions.updateTask}
        onAssign={actions.setAssignment}
        onDuplicate={handleDuplicate}
        onDelete={handleRequestDelete}
        onMove={handleMove}
        onSetStatus={handleSetStatus}
        onToggleDecision={actions.toggleDecisionAuthority}
        onSetCell={actions.setCellState}
        statuses={statuses}
        defaultStatus={defaultStatus}
        hasSections={hasSections}
        onAddTask={handleAddTask}
        onAddSection={() => openDialog({ kind: 'addSection' })}
        onAddRole={() => openDialog({ kind: 'addRole' })}
        onEditRole={(roleId) => openDialog({ kind: 'editRole', roleId })}
        onMoveRole={actions.moveRole}
        onDeleteRole={(roleId) => openDialog({ kind: 'deleteRole', roleId })}
        roleStats={roleStats}
        onShowRole={handleShowRole}
        collapsedSectionIds={collapsedSectionIds}
        onToggleSection={toggleSection}
        onSetAllCollapsed={(collapsed) => setCollapsedList(collapsed ? doc.sections.map((section) => section.id) : [])}
        canCollapse={!hasActiveFilters}
        compact={compactRows}
        onCompactChange={setCompactRows}
        onCloseDetails={handleCloseDetails}
        sortable={!hasActiveFilters}
        onPlaceTask={actions.placeTask}
        dense={layout === 'tablet'}
      />
    )

  return (
    <TooltipProvider delayDuration={300}>
      <div className="flex h-dvh flex-col bg-slate-100/70 text-foreground dark:bg-background">
        <AppHeader
          doc={doc}
          saveState={saveState}
          getDocument={actions.getDocument}
          onImport={handleImport}
          onAddTask={handleAddTask}
          canAddTask={hasSections}
          onOpenSettings={() => openDialog({ kind: 'settings' })}
          onRenumber={() => openDialog({ kind: 'renumber' })}
          onCompare={() => changeView('compare')}
          onPrint={() => setPrintOpen(true)}
          onNewDocument={() => openDialog({ kind: 'newDocument' })}
          onOpenNavigation={() => setNavigationOpen(true)}
          onOpenMenu={() => setMenuOpen(true)}
          onToggleSearch={() => setSearchOpen((open) => !open)}
          searchOpen={searchOpen}
          hasQuery={query.trim() !== ''}
          theme={theme.effective}
          onToggleTheme={theme.toggle}
          view={view}
          onViewChange={changeView}
          layout={layout}
        />
        {isPhone && searchOpen && (
          <div className="relative border-b bg-card px-3 py-2">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-6 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              ref={searchRef}
              type="search"
              value={query}
              onChange={(event) => handleQueryChange(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  setQuery('')
                  setSearchOpen(false)
                }
              }}
              placeholder="Aufgaben durchsuchen"
              aria-label="Aufgaben durchsuchen"
              className="h-10 bg-background pr-9 pl-9 [&::-webkit-search-cancel-button]:hidden"
            />
            <button
              type="button"
              onClick={() => {
                setQuery('')
                setSearchOpen(false)
              }}
              aria-label="Suche schließen"
              className="absolute top-1/2 right-5 -translate-y-1/2 rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <XIcon className="size-4" />
            </button>
          </div>
        )}

        <div className="flex min-h-0 flex-1">
          {!isPhone && (
            <aside
              aria-label="Navigation"
              className={cn(
                'shrink-0 border-r bg-sidebar transition-[width] duration-200',
                sidebarIsCollapsed ? 'w-14' : 'w-72',
              )}
            >
              {sidebar(true)}
            </aside>
          )}

          <main className={cn('flex min-w-0 flex-1 flex-col', !isPhone && 'p-3 lg:p-4')}>
            <div
              className={cn(
                'flex min-h-0 flex-1 flex-col overflow-hidden bg-card',
                !isPhone && 'rounded-xl border shadow-sm',
              )}
            >
              {isPhone ? (
                <div className="border-b">
                  <div className="flex items-end justify-between gap-3 px-4 pt-3 pb-2 [&_h2]:text-lg [&_p]:text-xs">
                    {heading}
                    {docsSwitch}
                  </div>
                  {/* One scrollable row of filter chips (no wrapping). */}
                  {filters && (
                    <div className="overflow-x-auto px-3 pb-2 [scrollbar-width:none]">
                      <div className="flex w-max items-center gap-1">{filters}</div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b px-5 py-4">
                  {heading}
                  {docsSwitch}
                  {filters}
                </div>
              )}
              {content}
            </div>
          </main>

          {isDesktop && detailsPanel && (
            <aside aria-label="Aufgabendetails" className="w-96 shrink-0 border-l bg-card">
              {detailsPanel}
            </aside>
          )}
        </div>

        {/* Phones: the views as a bar at the bottom, "Zeile hinzufügen" as a floating button. */}
        {isPhone && (
          <>
            {view === 'tasks' && hasSections && (
              <Button
                size="icon-lg"
                aria-label="Zeile hinzufügen"
                onClick={handleAddTask}
                className="fixed right-4 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 size-14 rounded-full shadow-lg"
              >
                <PlusIcon className="size-6" />
              </Button>
            )}
            <ViewTabBar view={view} onChange={changeView} />
          </>
        )}

        {!isDesktop && (
          <Sheet open={Boolean(selected)} onOpenChange={(open) => !open && setSelectedTaskId(null)}>
            <SheetContent
              side={isPhone ? 'bottom' : 'right'}
              className={cn(
                'gap-0 p-0',
                isPhone ? 'rounded-t-2xl pb-[env(safe-area-inset-bottom)] data-[side=bottom]:h-[88dvh]' : 'w-full sm:max-w-md',
              )}
              showCloseButton={false}
              aria-describedby={undefined}
            >
              <SheetTitle className="sr-only">Aufgabendetails</SheetTitle>
              {isPhone && <div className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-muted-foreground/30" aria-hidden />}
              <div className="min-h-0 flex-1 overflow-y-auto">{detailsPanel}</div>
            </SheetContent>
          </Sheet>
        )}

        {isPhone && (
          <Sheet open={navigationOpen} onOpenChange={setNavigationOpen}>
            <SheetContent side="left" className="w-80 bg-sidebar p-0" aria-describedby={undefined}>
              <SheetTitle className="sr-only">Themenbereiche</SheetTitle>
              {sidebar(false)}
            </SheetContent>
          </Sheet>
        )}

        {!isDesktop && (
          <AppMenuSheet
            open={menuOpen}
            onOpenChange={setMenuOpen}
            side={isPhone ? 'bottom' : 'right'}
            saveState={saveState}
            getDocument={actions.getDocument}
            onImport={handleImport}
            onOpenSettings={() => openDialog({ kind: 'settings' })}
            onRenumber={() => openDialog({ kind: 'renumber' })}
            onCompare={() => changeView('compare')}
            onPrint={() => setPrintOpen(true)}
            onNewDocument={() => openDialog({ kind: 'newDocument' })}
            theme={theme.effective}
            onToggleTheme={theme.toggle}
          />
        )}

        <PrintDialog
          open={printOpen}
          onOpenChange={setPrintOpen}
          doc={doc}
          sections={scopeSections}
          scope={activeSection ? `Themenbereich „${activeSection.title}“` : 'Alle Themenbereiche'}
        />

        <StructureDialogs
          dialog={dialog}
          onClose={() => setDialog(null)}
          doc={doc}
          actions={actions}
          onSectionCreated={(section) => handleSelectSection(section.id)}
          onNewDocument={resetView}
          onRenumbered={handleRenumbered}
        />

        <AlertDialog open={deleteCandidate !== undefined} onOpenChange={(open) => !open && setDeleteCandidateId(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Aufgabe löschen?</AlertDialogTitle>
              <AlertDialogDescription>
                {deleteCandidate && taskNumber(deleteCandidate.id)} „{deleteCandidate?.title}“ wird mit allen
                Zuordnungen entfernt. Ihre Nummer wird nicht neu vergeben.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Abbrechen</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={handleConfirmDelete}>
                Löschen
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <Toaster position={isPhone ? 'top-center' : 'bottom-center'} theme={theme.preference} />
      </div>
    </TooltipProvider>
  )
}
