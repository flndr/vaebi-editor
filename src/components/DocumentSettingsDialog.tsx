import { ArrowDownIcon, ArrowUpIcon, PlusIcon, Trash2Icon, TriangleAlertIcon } from 'lucide-react'
import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import {
  countTasksWithRemovedStatus,
  validateDocumentMeta,
  validateStatusRows,
} from '@/features/raci/raci.structure'
import type { DocumentMeta, StatusRow } from '@/features/raci/raci.structure'
import type { RaciDocument } from '@/features/raci/raci.types'
import { getDefaultTaskStatus, getTaskStatuses } from '@/features/raci/raci.workflow'
import { cn } from '@/lib/utils'
import { WARNING_STYLE } from './raci-styles'

interface DocumentSettingsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  doc: RaciDocument
  onSubmit: (meta: DocumentMeta, statuses: StatusRow[], defaultStatus: string) => void
}

export function DocumentSettingsDialog({ open, onOpenChange, doc, onSubmit }: DocumentSettingsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Dokumenteinstellungen</DialogTitle>
          <DialogDescription>Titel, Version und Status der Matrix sowie die wählbaren Aufgabenstatus.</DialogDescription>
        </DialogHeader>
        <SettingsForm doc={doc} onSubmit={onSubmit} onCancel={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}

interface EditableRow extends StatusRow {
  key: number
}

function SettingsForm({
  doc,
  onSubmit,
  onCancel,
}: Pick<DocumentSettingsDialogProps, 'doc' | 'onSubmit'> & { onCancel: () => void }) {
  const [meta, setMeta] = useState<DocumentMeta>({
    title: doc.title,
    version: doc.version,
    status: doc.status,
  })
  const [rows, setRows] = useState<EditableRow[]>(() =>
    getTaskStatuses(doc).map((status, index) => ({ key: index, original: status, value: status })),
  )
  const nextKey = useRef(rows.length)
  const [defaultKey, setDefaultKey] = useState(
    () => rows.find((row) => row.original === getDefaultTaskStatus(doc))?.key ?? rows[0]?.key,
  )
  const [submitted, setSubmitted] = useState(false)

  const defaultStatus = rows.find((row) => row.key === defaultKey)?.value ?? ''
  const metaErrors = validateDocumentMeta(meta)
  const statusError = validateStatusRows(rows, defaultStatus)
  const affected = countTasksWithRemovedStatus(doc, rows)

  const setField = (field: keyof DocumentMeta) => (event: { target: { value: string } }) =>
    setMeta((current) => ({ ...current, [field]: event.target.value }))
  const updateRow = (key: number, value: string) =>
    setRows((current) => current.map((row) => (row.key === key ? { ...row, value } : row)))
  const moveRow = (index: number, delta: -1 | 1) =>
    setRows((current) => {
      const next = [...current]
      const target = index + delta
      if (target < 0 || target >= next.length) return current
      ;[next[index], next[target]] = [next[target]!, next[index]!]
      return next
    })
  const removeRow = (key: number) => {
    const remaining = rows.filter((row) => row.key !== key)
    setRows(remaining)
    if (key === defaultKey) setDefaultKey(remaining[0]?.key)
  }
  const addRow = () => {
    const key = nextKey.current++
    setRows((current) => [...current, { key, value: '' }])
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    setSubmitted(true)
    if (metaErrors.title || statusError) return
    onSubmit(meta, rows.map(({ original, value }) => ({ original, value })), defaultStatus)
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-5" noValidate>
      <section aria-labelledby="settings-document" className="grid gap-3">
        <h3 id="settings-document" className="text-sm font-semibold">
          Dokument
        </h3>
        <div className="grid gap-1.5">
          <Label htmlFor="settings-title">Titel *</Label>
          <Input
            id="settings-title"
            value={meta.title}
            onChange={setField('title')}
            aria-invalid={submitted && Boolean(metaErrors.title)}
          />
          {submitted && metaErrors.title && <p className="text-xs text-destructive">{metaErrors.title}</p>}
        </div>
        <div className="grid grid-cols-[8rem_1fr] gap-3">
          <div className="grid gap-1.5">
            <Label htmlFor="settings-version">Version</Label>
            <Input id="settings-version" value={meta.version} onChange={setField('version')} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="settings-status">Status</Label>
            <Input
              id="settings-status"
              value={meta.status}
              onChange={setField('status')}
              placeholder="z. B. Entwurf"
            />
          </div>
        </div>
      </section>

      <Separator />

      <section aria-labelledby="settings-statuses" className="grid gap-3">
        <div>
          <h3 id="settings-statuses" className="text-sm font-semibold">
            Aufgabenstatus
          </h3>
          <p className="text-xs text-muted-foreground">
            Wählbare Status im Detailbereich. Der markierte Standardstatus gilt für neue Aufgaben.
          </p>
        </div>
        <ul className="grid gap-1.5">
          {rows.map((row, index) => (
            <li key={row.key} className="flex items-center gap-2">
              <input
                type="radio"
                name="default-status"
                className="size-4 accent-primary"
                checked={row.key === defaultKey}
                onChange={() => setDefaultKey(row.key)}
                aria-label={`„${row.value || 'Neuer Status'}“ als Standardstatus`}
                title="Standardstatus für neue Aufgaben"
              />
              <Input
                value={row.value}
                onChange={(event) => updateRow(row.key, event.target.value)}
                aria-label={`Status ${index + 1}`}
                placeholder="Neuer Status"
                className="h-8"
                autoFocus={row.original === undefined && row.value === ''}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Nach oben"
                disabled={index === 0}
                onClick={() => moveRow(index, -1)}
              >
                <ArrowUpIcon />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Nach unten"
                disabled={index === rows.length - 1}
                onClick={() => moveRow(index, 1)}
              >
                <ArrowDownIcon />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`Status „${row.value}“ entfernen`}
                className="text-muted-foreground hover:text-destructive"
                onClick={() => removeRow(row.key)}
              >
                <Trash2Icon />
              </Button>
            </li>
          ))}
        </ul>
        <div>
          <Button type="button" variant="outline" size="sm" onClick={addRow}>
            <PlusIcon /> Status hinzufügen
          </Button>
        </div>
        {affected > 0 && !statusError && (
          <p className={cn('flex items-start gap-2 rounded-md p-2.5 text-sm', WARNING_STYLE)}>
            <TriangleAlertIcon className="mt-0.5 size-4 shrink-0 text-amber-500" aria-hidden />
            {affected === 1 ? '1 Aufgabe erhält' : `${affected} Aufgaben erhalten`} den Standardstatus „
            {defaultStatus}“, weil ihr Status entfernt wird.
          </p>
        )}
        {submitted && statusError && <p className="text-xs text-destructive">{statusError}</p>}
      </section>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Abbrechen
        </Button>
        <Button type="submit">Speichern</Button>
      </DialogFooter>
    </form>
  )
}
