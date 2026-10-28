import {
  CircleAlertIcon,
  CircleCheckIcon,
  FilePlusIcon,
  GitCompareArrowsIcon,
  ListOrderedIcon,
  MenuIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PlusIcon,
  PrinterIcon,
  SearchIcon,
  SettingsIcon,
} from 'lucide-react'
import type { SaveState } from '@/app/useRaciEditor'
import { APP_NAME, appVersionText } from '@/lib/app-name'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import type { RaciDocument } from '@/features/raci/raci.types'
import type { Layout } from '@/hooks/use-layout'
import { cn } from '@/lib/utils'
import { AppIcon } from './AppIcon'
import { ImportExportActions } from './ImportExportActions'
import { WARNING_STYLE } from './raci-styles'
import { ThemeSwitch } from './ThemeSwitch'
import { ViewSwitch } from './ViewSwitch'
import type { MainView } from './ViewSwitch'

interface AppHeaderProps {
  doc: RaciDocument
  saveState: SaveState
  getDocument: () => RaciDocument
  onImport: (doc: RaciDocument) => void
  onAddTask: () => void
  /** Tasks need a Themenbereich; without one the button is disabled. */
  canAddTask: boolean
  onOpenSettings: () => void
  /** Gives out new numbers in the current order (after a confirmation). */
  onRenumber: () => void
  /** Opens the comparison of two versions. */
  onCompare: () => void
  /** Opens the print dialog (matrix and/or one block per task). */
  onPrint: () => void
  onNewDocument: () => void
  /** Phones: opens the Themenbereiche as a sheet. */
  onOpenNavigation: () => void
  /** Phones and tablets: opens the menu ⋯ as a sheet (the desktop has a dropdown here). */
  onOpenMenu: () => void
  /** Phones: shows or hides the search field under the header. */
  onToggleSearch: () => void
  searchOpen: boolean
  /** A search text is active (the search button is marked while the field is hidden). */
  hasQuery: boolean
  /** Theme currently shown (OS setting or the user's override). */
  theme: 'light' | 'dark'
  onToggleTheme: () => void
  /** Matrix of tasks or overview of roles (switch in the middle of the header). */
  view: MainView
  onViewChange: (view: MainView) => void
  layout: Layout
}

/**
 * Desktop: title with status, the view switch in the middle, Import, Export, "Zeile hinzufügen" and
 * the menu ⋯. Tablet: the same in one row with icon buttons. Phone: ☰, title, search and ⋯ only –
 * the views are a bar at the bottom, "+" a floating button, everything else in the sheet ⋯.
 */
export function AppHeader({
  doc,
  saveState,
  getDocument,
  onImport,
  onAddTask,
  canAddTask,
  onOpenSettings,
  onRenumber,
  onCompare,
  onPrint,
  onNewDocument,
  onOpenNavigation,
  onOpenMenu,
  onToggleSearch,
  searchOpen,
  hasQuery,
  theme,
  onToggleTheme,
  view,
  onViewChange,
  layout,
}: AppHeaderProps) {
  // "Entwurf – gemeinschaftlich abzustimmen" → "Entwurf"
  const shortStatus = doc.status.split(' – ')[0]?.trim() || doc.status
  const statusBadge = shortStatus && (
    <Tooltip>
      <TooltipTrigger asChild>
        <Badge tabIndex={0} className={cn('shrink-0 border-transparent', WARNING_STYLE)} aria-label={`Status: ${doc.status}`}>
          {shortStatus}
        </Badge>
      </TooltipTrigger>
      <TooltipContent className="max-w-80">
        <p className="font-semibold">{doc.status}</p>
        {doc.version && <p className="opacity-80">Version {doc.version}</p>}
      </TooltipContent>
    </Tooltip>
  )

  if (layout === 'phone') {
    return (
      <header className="flex items-center gap-1 border-b bg-card px-2 py-1.5 pt-[max(0.375rem,env(safe-area-inset-top))]">
        <Button variant="ghost" size="icon" aria-label="Themenbereiche anzeigen" onClick={onOpenNavigation}>
          <MenuIcon />
        </Button>
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <h1 className="truncate text-base font-semibold tracking-tight" title={doc.title}>
            {doc.title}
          </h1>
          {statusBadge}
        </div>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Suchen"
          aria-pressed={searchOpen}
          className={cn(hasQuery && !searchOpen && 'text-primary')}
          onClick={onToggleSearch}
        >
          <SearchIcon />
        </Button>
        <Button variant="ghost" size="icon" aria-label="Weitere Aktionen" onClick={onOpenMenu}>
          <MoreHorizontalIcon />
        </Button>
      </header>
    )
  }

  if (layout === 'tablet') {
    return (
      <header className="flex items-center gap-3 border-b bg-card px-4 py-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
        <AppIcon className="size-8 shrink-0" />
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <h1 className="truncate text-lg font-semibold tracking-tight" title={doc.title}>
            {doc.title}
          </h1>
          {statusBadge}
        </div>
        <ViewSwitch view={view} onChange={onViewChange} />
        {/* Icon buttons only; the labels stay for screen readers. */}
        <div className="flex items-center gap-1 [&_button]:px-2.5 [&_button>span]:sr-only">
          <ImportExportActions getDocument={getDocument} onImport={onImport} />
        </div>
        <Button onClick={onAddTask} disabled={!canAddTask} title={canAddTask ? undefined : 'Zuerst einen Themenbereich anlegen'}>
          <PlusIcon /> Zeile hinzufügen
        </Button>
        <Button variant="ghost" size="icon" aria-label="Weitere Aktionen" onClick={onOpenMenu}>
          <MoreHorizontalIcon />
        </Button>
      </header>
    )
  }

  return (
    // A three-column grid keeps the view switch exactly in the middle.
    <header className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-x-4 gap-y-2 border-b bg-card px-6 py-3">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <AppIcon className="size-9 shrink-0" />
        <div className="min-w-0">
          <div className="flex min-w-0 items-center gap-2">
            <h1 className="truncate text-lg font-semibold tracking-tight" title={doc.title}>
              {doc.title}
            </h1>
            {statusBadge}
            <Button
              variant="ghost"
              size="icon-xs"
              className="text-muted-foreground"
              aria-label="Dokumenteinstellungen"
              title="Titel, Version, Status und Aufgabenstatus bearbeiten"
              onClick={onOpenSettings}
            >
              <PencilIcon />
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
            <span className="font-medium">{APP_NAME}</span>
            <span aria-hidden>·</span>
            <SaveIndicator saveState={saveState} />
          </div>
        </div>
      </div>

      <ViewSwitch view={view} onChange={onViewChange} />

      <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
        <ImportExportActions getDocument={getDocument} onImport={onImport} />
        <Tooltip>
          <TooltipTrigger asChild>
            {/* The wrapper keeps the tooltip working while the button is disabled. */}
            <span tabIndex={canAddTask ? -1 : 0} className="inline-flex">
              <Button onClick={onAddTask} disabled={!canAddTask}>
                <PlusIcon /> Zeile hinzufügen
              </Button>
            </span>
          </TooltipTrigger>
          {!canAddTask && <TooltipContent>Zuerst einen Themenbereich anlegen</TooltipContent>}
        </Tooltip>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Weitere Aktionen">
              <MoreHorizontalIcon />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-64">
            <DropdownMenuItem onSelect={onOpenSettings}>
              <SettingsIcon /> Dokumenteinstellungen…
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onRenumber}>
              <ListOrderedIcon /> Nummern neu vergeben…
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onCompare}>
              <GitCompareArrowsIcon /> Versionen vergleichen…
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onPrint}>
              <PrinterIcon /> Drucken / PDF…
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={onNewDocument}>
              <FilePlusIcon /> Neue leere Matrix…
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
              {APP_NAME} · {appVersionText()}
            </DropdownMenuLabel>
          </DropdownMenuContent>
        </DropdownMenu>
        <ThemeSwitch effective={theme} onToggle={onToggleTheme} />
      </div>
    </header>
  )
}

function SaveIndicator({ saveState }: { saveState: SaveState }) {
  if (saveState.status === 'error') {
    return (
      <span role="alert" className="flex items-center gap-1.5 text-destructive">
        <CircleAlertIcon className="size-3.5 shrink-0" aria-hidden />
        {saveState.message}
      </span>
    )
  }
  return (
    <span className="flex items-center gap-1.5" aria-live="polite">
      <CircleCheckIcon className="size-3.5 shrink-0 text-emerald-500" aria-hidden />
      Alle Änderungen lokal gespeichert
    </span>
  )
}
