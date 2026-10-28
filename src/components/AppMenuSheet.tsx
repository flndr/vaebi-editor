import {
  BookOpenIcon,
  FilePlusIcon,
  GitCompareArrowsIcon,
  ListOrderedIcon,
  MoonIcon,
  PrinterIcon,
  SettingsIcon,
  SunIcon,
} from 'lucide-react'
import { useState } from 'react'
import type { SaveState } from '@/app/useRaciEditor'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import type { RaciDocument } from '@/features/raci/raci.types'
import { APP_NAME, appVersionText } from '@/lib/app-name'
import { cn } from '@/lib/utils'
import { ImportExportActions } from './ImportExportActions'
import { LegendContent } from './Legend'

interface AppMenuSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** From below on phones, from the right on tablets. */
  side: 'bottom' | 'right'
  saveState: SaveState
  getDocument: () => RaciDocument
  onImport: (doc: RaciDocument) => void
  onOpenSettings: () => void
  onRenumber: () => void
  onCompare: () => void
  onPrint: () => void
  onNewDocument: () => void
  theme: 'light' | 'dark'
  onToggleTheme: () => void
}

/** Classes of a sheet from below: a handle, rounded top, room for the home indicator. */
const BOTTOM_SHEET = 'data-[side=bottom]:max-h-[90dvh] rounded-t-2xl pb-[env(safe-area-inset-bottom)]'

/**
 * The menu ⋯ on phones and tablets: Import and Export, the legend and the actions of the desktop
 * menu as a list of large rows in a sheet (touch targets), with the save state at the end.
 */
export function AppMenuSheet({
  open,
  onOpenChange,
  side,
  saveState,
  getDocument,
  onImport,
  onOpenSettings,
  onRenumber,
  onCompare,
  onPrint,
  onNewDocument,
  theme,
  onToggleTheme,
}: AppMenuSheetProps) {
  const [legendOpen, setLegendOpen] = useState(false)
  const items = [
    { Icon: BookOpenIcon, label: 'Legende', onSelect: () => setLegendOpen(true) },
    { Icon: SettingsIcon, label: 'Dokumenteinstellungen…', onSelect: onOpenSettings },
    { Icon: ListOrderedIcon, label: 'Nummern neu vergeben…', onSelect: onRenumber },
    { Icon: GitCompareArrowsIcon, label: 'Versionen vergleichen…', onSelect: onCompare },
    { Icon: PrinterIcon, label: 'Drucken / PDF…', onSelect: onPrint },
    {
      Icon: theme === 'dark' ? SunIcon : MoonIcon,
      label: theme === 'dark' ? 'Helle Darstellung' : 'Dunkle Darstellung',
      onSelect: onToggleTheme,
    },
    { Icon: FilePlusIcon, label: 'Neue leere Matrix…', onSelect: onNewDocument, destructive: true },
  ]
  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side={side}
          className={cn('gap-0 overflow-y-auto p-0', side === 'right' ? 'w-80' : BOTTOM_SHEET)}
          showCloseButton={side === 'right'}
          aria-describedby={undefined}
        >
          {side === 'bottom' && <Handle />}
          <SheetTitle className="px-5 pt-4 pb-2 text-sm font-medium text-muted-foreground">
            {APP_NAME} · {appVersionText()}
          </SheetTitle>
          <div className="flex gap-2 px-4 pb-2 [&_button]:flex-1">
            <ImportExportActions
              getDocument={getDocument}
              onImport={(doc) => {
                onOpenChange(false)
                onImport(doc)
              }}
            />
          </div>
          <ul className="flex flex-col py-1" aria-label="Weitere Aktionen">
            {items.map(({ Icon, label, onSelect, destructive }) => (
              <li key={label}>
                <button
                  type="button"
                  onClick={() => {
                    onOpenChange(false)
                    onSelect()
                  }}
                  className={cn(
                    'flex w-full items-center gap-3 px-5 py-3 text-left text-sm outline-none focus-visible:bg-muted active:bg-muted',
                    destructive && 'text-destructive',
                  )}
                >
                  <Icon className="size-4 opacity-70" aria-hidden /> {label}
                </button>
              </li>
            ))}
          </ul>
          <p className={cn('px-5 pt-1 pb-4 text-xs', saveState.status === 'error' ? 'text-destructive' : 'text-muted-foreground')}>
            {saveState.status === 'error' ? saveState.message : 'Alle Änderungen lokal gespeichert'}
          </p>
        </SheetContent>
      </Sheet>

      <Sheet open={legendOpen} onOpenChange={setLegendOpen}>
        <SheetContent
          side={side}
          className={cn('gap-0 overflow-y-auto p-0', side === 'right' ? 'w-96' : BOTTOM_SHEET)}
          showCloseButton
          aria-describedby={undefined}
        >
          {side === 'bottom' && <Handle />}
          <SheetTitle className="px-5 pt-3 pb-3 text-base font-semibold">Legende</SheetTitle>
          <section aria-label="Legende" className="px-5 pb-5">
            <LegendContent letters={side === 'bottom' ? 'plain' : 'badges'} size="base" />
          </section>
        </SheetContent>
      </Sheet>
    </>
  )
}

function Handle() {
  return <div className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-muted-foreground/30" aria-hidden />
}
