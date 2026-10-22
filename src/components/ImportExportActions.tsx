import { DownloadIcon, UploadIcon } from 'lucide-react'
import { useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { toast } from 'sonner'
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  decodeFileContent,
  downloadJson,
  exportFileName,
  parseRaciJson,
  serializeDocument,
} from '@/features/raci/raci.io'
import { LETTER_CHANGES } from '@/features/raci/raci.migrate'
import type { RaciDocument } from '@/features/raci/raci.types'
import { allTasks } from '@/features/raci/raci.validation'
import { rememberVersion } from '@/features/raci/raci.versions'

const MAX_ERRORS_SHOWN = 20

interface ImportExportActionsProps {
  getDocument: () => RaciDocument
  onImport: (doc: RaciDocument) => void
}

export function ImportExportActions({ getDocument, onImport }: ImportExportActionsProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<{ fileName: string; doc: RaciDocument; migrated: boolean } | null>(null)
  const [failure, setFailure] = useState<{ fileName: string; errors: string[] } | null>(null)

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = '' // allow choosing the same file again
    if (!file) return
    let text: string
    try {
      text = decodeFileContent(new Uint8Array(await file.arrayBuffer()))
    } catch {
      setFailure({ fileName: file.name, errors: ['Die Datei konnte nicht gelesen werden.'] })
      return
    }
    const result = parseRaciJson(text)
    if (result.ok) setPending({ fileName: file.name, doc: result.doc, migrated: result.migrated })
    else setFailure({ fileName: file.name, errors: result.errors })
  }

  const handleExport = () => {
    const doc = getDocument()
    const fileName = exportFileName(doc.title)
    const text = serializeDocument(doc)
    downloadJson(fileName, text)
    // Remembered in this browser, to compare with later ("Versionen vergleichen").
    rememberVersion({ kind: 'export', fileName, title: doc.title, text })
    toast.success('Export erstellt', { description: fileName })
  }

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={handleFile}
        data-testid="import-file-input"
      />
      <Button variant="outline" onClick={() => inputRef.current?.click()}>
        <UploadIcon /> <span className="max-sm:sr-only">Import</span>
      </Button>
      <Button variant="outline" onClick={handleExport}>
        <DownloadIcon /> <span className="max-sm:sr-only">Export</span>
      </Button>

      <AlertDialog open={pending !== null} onOpenChange={(open) => !open && setPending(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Aktuelle Daten ersetzen?</AlertDialogTitle>
            <AlertDialogDescription>
              Die Datei „{pending?.fileName}“ ist gültig. Beim Import werden alle aktuell geladenen
              Daten ersetzt. Exportieren Sie den aktuellen Stand vorher, falls Sie ihn behalten möchten.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {pending && (
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-lg bg-muted p-3 text-sm">
              <dt className="text-muted-foreground">Titel</dt>
              <dd>{pending.doc.title}</dd>
              <dt className="text-muted-foreground">Version</dt>
              <dd>{pending.doc.version}</dd>
              <dt className="text-muted-foreground">Inhalt</dt>
              <dd>
                {pending.doc.sections.length} Themenbereiche · {allTasks(pending.doc).length} Aufgaben ·{' '}
                {pending.doc.roles.length} Rollen
              </dd>
            </dl>
          )}
          {pending?.migrated && (
            <p className="rounded-lg bg-blue-50 p-3 text-sm text-blue-800 dark:bg-blue-500/10 dark:text-blue-200">
              Ältere Datei mit den Kürzeln A, R, C: Die Zuordnungen werden auf die neuen Kürzel umgestellt (
              {LETTER_CHANGES}). Inhaltlich ändert sich nichts.
            </p>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel>Abbrechen</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (pending) {
                  rememberVersion({
                    kind: 'import',
                    fileName: pending.fileName,
                    title: pending.doc.title,
                    text: serializeDocument(pending.doc),
                  })
                  onImport(pending.doc)
                }
                setPending(null)
              }}
            >
              Daten ersetzen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={failure !== null} onOpenChange={(open) => !open && setFailure(null)}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Import fehlgeschlagen</DialogTitle>
            <DialogDescription>
              „{failure?.fileName}“ ist keine gültige Matrix-Datei. Die vorhandenen Daten wurden nicht verändert.
            </DialogDescription>
          </DialogHeader>
          {failure && (
            <ul className="max-h-80 list-disc space-y-1 overflow-y-auto rounded-lg bg-red-50 py-3 pr-3 pl-8 text-sm text-red-800 dark:bg-red-500/10 dark:text-red-300">
              {failure.errors.slice(0, MAX_ERRORS_SHOWN).map((error, index) => (
                <li key={index}>{error}</li>
              ))}
              {failure.errors.length > MAX_ERRORS_SHOWN && (
                <li className="list-none">… und {failure.errors.length - MAX_ERRORS_SHOWN} weitere Fehler</li>
              )}
            </ul>
          )}
          <DialogFooter>
            <Button onClick={() => setFailure(null)}>Schließen</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
