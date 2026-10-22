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
  onOpenNavigation: () => void
  /** Theme currently shown (OS setting or the user's override). */
  theme: 'light' | 'dark'
  onToggleTheme: () => void
  /** Matrix of tasks or overview of roles (switch in the middle of the header). */
  view: MainView
  onViewChange: (view: MainView) => void
}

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
  theme,
  onToggleTheme,
  view,
  onViewChange,
}: AppHeaderProps) {
  // "Entwurf – gemeinschaftlich abzustimmen" → "Entwurf"
  const shortStatus = doc.status.split(' – ')[0]?.trim() || doc.status

  return (
    // From xl on a three-column grid keeps the view switch exactly in the middle.
    <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b bg-card px-4 py-3 lg:px-6 xl:grid xl:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
      <Button
        variant="ghost"
        size="icon"
        className="md:hidden"
        aria-label="Themenbereiche anzeigen"
        onClick={onOpenNavigation}
      >
        <MenuIcon />
      </Button>
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <AppIcon className="hidden size-9 shrink-0 sm:block" />
        <div className="min-w-0">
          <div className="flex min-w-0 items-center gap-2">
            <h1 className="truncate text-lg font-semibold tracking-tight" title={doc.title}>
              {doc.title}
            </h1>
            {shortStatus && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Badge
                    tabIndex={0}
                    className={cn('border-transparent', WARNING_STYLE)}
                    aria-label={`Status: ${doc.status}`}
                  >
                    {shortStatus}
                  </Badge>
                </TooltipTrigger>
                <TooltipContent className="max-w-80">
                  <p className="font-semibold">{doc.status}</p>
                  {doc.version && <p className="opacity-80">Version {doc.version}</p>}
                </TooltipContent>
              </Tooltip>
            )}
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

      <div className="ml-auto flex flex-wrap items-center gap-2 xl:justify-end">
        <ImportExportActions getDocument={getDocument} onImport={onImport} />
        <Tooltip>
          <TooltipTrigger asChild>
            {/* The wrapper keeps the tooltip working while the button is disabled. */}
            <span tabIndex={canAddTask ? -1 : 0} className="inline-flex">
              <Button onClick={onAddTask} disabled={!canAddTask}>
                <PlusIcon /> <span className="max-sm:sr-only">Zeile hinzufügen</span>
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
