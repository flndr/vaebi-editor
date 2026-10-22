import { ArrowRightIcon, FileUpIcon, MinusIcon, PrinterIcon } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectSeparator, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  compareDocuments,
  countChanges,
  describeDocumentChange,
  describeRoleDiff,
  describeSectionDiff,
  describeTaskChange,
  describeTaskHolders,
  summarize,
} from '@/features/raci/raci.diff'
import type { Comparison, TaskChange, TaskDiff } from '@/features/raci/raci.diff'
import { decodeFileContent, parseRaciJson, serializeDocument } from '@/features/raci/raci.io'
import type { RaciDocument } from '@/features/raci/raci.types'
import { loadVersions, versionLabel } from '@/features/raci/raci.versions'
import type { SavedVersion } from '@/features/raci/raci.versions'
import { cn } from '@/lib/utils'
import { PrintJob } from './PrintJob'
import { ResponsibilityBadge, ValueBadges } from './RaciCell'
import { TASK_NUMBER } from './raci-styles'

/** One side of the comparison: the current state, a remembered export/import or a chosen file. */
type Side = { kind: 'current' } | { kind: 'saved'; id: string } | { kind: 'file'; name: string; doc: RaciDocument }
type SideName = 'before' | 'after'

const PICK_FILE = 'pick-file'

const sideValue = (side: Side | null) =>
  side === null ? '' : side.kind === 'current' ? 'current' : side.kind === 'saved' ? `saved:${side.id}` : 'file'

/**
 * Compares two versions of the matrix: the current state, one of the last exports or imports of
 * this browser, or any file. The differences are told as sentences per task.
 */
export function CompareView({ current }: { current: RaciDocument }) {
  const [versions] = useState(loadVersions)
  // Before: the newest remembered version that differs from now; after: the current state.
  const [before, setBefore] = useState<Side | null>(() => {
    const now = serializeDocument(current)
    const version = versions.find((entry) => entry.text !== now) ?? versions[0]
    return version ? { kind: 'saved', id: version.id } : null
  })
  const [after, setAfter] = useState<Side>({ kind: 'current' })
  const [errors, setErrors] = useState<Partial<Record<SideName, string>>>({})
  /** Set while printing: the date shown on the page. */
  const [printedAt, setPrintedAt] = useState<Date | null>(null)
  const inputs = { before: useRef<HTMLInputElement>(null), after: useRef<HTMLInputElement>(null) }

  const savedDocs = useMemo(() => {
    const docs = new Map<string, RaciDocument>()
    for (const version of versions) {
      const result = parseRaciJson(version.text)
      if (result.ok) docs.set(version.id, result.doc)
    }
    return docs
  }, [versions])

  const resolve = (side: Side | null): { doc: RaciDocument; label: string } | null => {
    if (side === null) return null
    if (side.kind === 'current') return { doc: current, label: 'Aktueller Stand' }
    if (side.kind === 'file') return { doc: side.doc, label: `Datei „${side.name}“` }
    const version = versions.find((entry) => entry.id === side.id)
    const doc = savedDocs.get(side.id)
    return version && doc ? { doc, label: versionLabel(version) } : null
  }
  const older = resolve(before)
  const newer = resolve(after)
  const comparison = older && newer ? compareDocuments(older.doc, newer.doc) : null

  const setSide = (name: SideName, side: Side) => (name === 'before' ? setBefore(side) : setAfter(side))
  const choose = (name: SideName, value: string) => {
    if (value === PICK_FILE) inputs[name].current?.click()
    else if (value === 'current') setSide(name, { kind: 'current' })
    else if (value.startsWith('saved:')) setSide(name, { kind: 'saved', id: value.slice('saved:'.length) })
  }
  const readFile = (name: SideName) => async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    let result
    try {
      result = parseRaciJson(decodeFileContent(new Uint8Array(await file.arrayBuffer())))
    } catch {
      result = { ok: false as const, errors: ['Die Datei konnte nicht gelesen werden.'] }
    }
    if (result.ok) {
      setErrors((current) => ({ ...current, [name]: undefined }))
      setSide(name, { kind: 'file', name: file.name, doc: result.doc })
    } else {
      setErrors((current) => ({ ...current, [name]: `„${file.name}“ ist keine gültige Matrix: ${result.errors[0]}` }))
    }
  }

  const picker = (name: SideName, label: string, side: Side | null) => (
    <div className="grid min-w-0 gap-1.5">
      <Label htmlFor={`compare-${name}`} className="text-xs font-normal text-muted-foreground">
        {label}
      </Label>
      <Select value={sideValue(side)} onValueChange={(value) => choose(name, value)}>
        <SelectTrigger id={`compare-${name}`} className="w-80 max-w-full">
          <SelectValue placeholder="Version wählen" />
        </SelectTrigger>
        <SelectContent position="popper">
          <SelectItem value="current">Aktueller Stand</SelectItem>
          {side?.kind === 'file' && <SelectItem value="file">Datei „{side.name}“</SelectItem>}
          {versions.length > 0 && (
            <SelectGroup>
              <SelectSeparator />
              <SelectLabel>Exporte und Importe in diesem Browser</SelectLabel>
              {versions.map((version) => (
                <VersionItem key={version.id} version={version} />
              ))}
            </SelectGroup>
          )}
          <SelectSeparator />
          <SelectItem value={PICK_FILE}>Datei wählen…</SelectItem>
        </SelectContent>
      </Select>
      <input
        ref={inputs[name]}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={readFile(name)}
        data-testid={`compare-file-${name}`}
      />
      {errors[name] && <p className="max-w-80 text-xs text-destructive">{errors[name]}</p>}
    </div>
  )

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="flex flex-col gap-4 px-5 py-4">
        <div className="flex flex-wrap items-end gap-3">
          {picker('before', 'Vorher', before)}
          <ArrowRightIcon aria-hidden className="mb-2.5 size-4 text-muted-foreground" />
          {picker('after', 'Nachher', after)}
          {comparison && (
            <Button variant="ghost" size="sm" className="ml-auto text-muted-foreground" onClick={() => setPrintedAt(new Date())}>
              <PrinterIcon /> Drucken
            </Button>
          )}
        </div>

        {!older ? (
          <div className="flex max-w-xl flex-col items-start gap-3 rounded-lg border border-dashed p-5 text-sm text-muted-foreground">
            <p>
              Wählen Sie bei „Vorher“ einen früheren Stand: einen Export oder Import aus diesem Browser – diese merkt sich
              die App bei jedem Export und Import – oder eine Datei.
            </p>
            <Button variant="outline" onClick={() => inputs.before.current?.click()}>
              <FileUpIcon /> Datei wählen…
            </Button>
          </div>
        ) : (
          comparison && newer && <ComparisonReport comparison={comparison} />
        )}
      </div>

      {printedAt && comparison && older && newer && (
        <PrintJob onDone={() => setPrintedAt(null)}>
          <div className="bg-white p-2 text-[13px] text-[#172B4D]" style={{ fontFamily: "'Inter Variable', 'Segoe UI', sans-serif" }}>
            <h1 className="text-[18px] font-semibold">Vergleich: {older.label} → {newer.label}</h1>
            <p className="mb-4 text-[#5E6C84]">
              {newer.doc.title} · erstellt am {printedAt.toLocaleDateString('de-DE')}
            </p>
            <ComparisonReport comparison={comparison} />
          </div>
        </PrintJob>
      )}
    </div>
  )
}

function VersionItem({ version }: { version: SavedVersion }) {
  return (
    <SelectItem value={`saved:${version.id}`}>
      {versionLabel(version)}
      <span className="ml-1 text-xs text-muted-foreground">{version.fileName}</span>
    </SelectItem>
  )
}

/** Summary, general changes and the changed tasks per Themenbereich. */
function ComparisonReport({ comparison }: { comparison: Comparison }) {
  const count = countChanges(comparison)
  if (count === 0) {
    return <p className="rounded-lg border p-4 text-sm">Keine Unterschiede – beide Stände sind inhaltlich gleich.</p>
  }
  const summary = summarize(comparison)
  const tasks = [
    summary.addedTasks && `${summary.addedTasks} neu`,
    summary.removedTasks && `${summary.removedTasks} gelöscht`,
    summary.changedTasks && `${summary.changedTasks} geändert`,
  ].filter(Boolean)
  const general = [
    ...comparison.document.map(describeDocumentChange),
    ...comparison.roles.map(describeRoleDiff),
    ...comparison.sections.map(describeSectionDiff),
  ]
  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm" data-testid="compare-summary">
        <strong className="font-semibold">
          {count} {count === 1 ? 'Unterschied' : 'Unterschiede'}
        </strong>
        {tasks.length > 0 && <span className="text-muted-foreground"> · Aufgaben: {tasks.join(', ')}</span>}
      </p>
      {general.length > 0 && (
        <section aria-label="Allgemein" className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold">Allgemein</h3>
          <ul className="flex list-disc flex-col gap-1 rounded-lg border py-3 pr-3 pl-8 text-sm break-inside-avoid">
            {general.map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
        </section>
      )}
      {bySection(comparison).map((group) => (
        <section key={group.key} aria-label={group.label} className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold break-after-avoid">{group.label}</h3>
          {group.diffs.map((diff) => (
            <TaskCard key={`${diff.kind}-${diff.task.id}`} diff={diff} roleNames={comparison.roleNames} />
          ))}
        </section>
      ))}
    </div>
  )
}

/** The task differences grouped by their Themenbereich (now, or before for deleted tasks). */
function bySection(comparison: Comparison) {
  const groups: { key: string; label: string; diffs: TaskDiff[] }[] = []
  for (const diff of comparison.tasks) {
    const key = diff.task.section.id
    let group = groups.at(-1)
    if (group?.key !== key) {
      group = { key, label: `${diff.task.section.number} ${diff.task.section.title}`, diffs: [] }
      groups.push(group)
    }
    group.diffs.push(diff)
  }
  return groups
}

const KIND = {
  added: { label: 'Neu', className: 'bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/30' },
  removed: { label: 'Gelöscht', className: 'bg-red-50 text-red-700 ring-red-200 dark:bg-red-500/10 dark:text-red-300 dark:ring-red-500/30' },
  changed: { label: 'Geändert', className: 'bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/30' },
} as const

function TaskCard({ diff, roleNames }: { diff: TaskDiff; roleNames: Comparison['roleNames'] }) {
  return (
    <article aria-label={`${diff.task.number} ${diff.task.title}`} className="rounded-lg border p-3 break-inside-avoid">
      <div className="flex items-baseline gap-2">
        <span className={TASK_NUMBER}>{diff.task.number}</span>
        <span className={cn('font-medium', diff.kind === 'removed' && 'text-muted-foreground line-through')}>{diff.task.title}</span>
        <span className={cn('ml-auto shrink-0 rounded-full px-2 py-px text-[11px] font-medium ring-1 ring-inset', KIND[diff.kind].className)}>
          {KIND[diff.kind].label}
        </span>
      </div>
      {diff.kind === 'changed' ? (
        <ul className="mt-2 flex flex-col gap-1.5 text-sm">
          {diff.changes.map((change, index) => (
            <ChangeLine key={index} change={change} roleNames={roleNames} />
          ))}
        </ul>
      ) : (
        <p className="mt-1 text-sm text-muted-foreground">
          {diff.kind === 'added' ? 'Neue Aufgabe. ' : 'Aufgabe entfernt. '}
          {describeTaskHolders(diff.kind === 'added' ? diff.after : diff.before, roleNames)}
        </p>
      )}
    </article>
  )
}

/** A change as a sentence; cell changes and E also as letter badges (before → after). */
function ChangeLine({ change, roleNames }: { change: TaskChange; roleNames: Comparison['roleNames'] }) {
  return (
    <li className="flex items-start gap-2">
      <span aria-hidden className="inline-flex min-w-20 shrink-0 items-center gap-1 pt-px">
        {change.kind === 'assignment' && (
          <>
            <span className="line-through decoration-1 opacity-50">
              {change.before ? <ValueBadges value={change.before} /> : <MinusIcon className="size-3.5" />}
            </span>
            <ArrowRightIcon className="size-3 text-muted-foreground" />
            {change.after ? <ValueBadges value={change.after} /> : <MinusIcon className="size-3.5 text-muted-foreground" />}
          </>
        )}
        {change.kind === 'decision' && <ResponsibilityBadge letter="E" />}
      </span>
      <span>{describeTaskChange(change, roleNames)}</span>
    </li>
  )
}
