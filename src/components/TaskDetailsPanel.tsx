import { CopyIcon, Trash2Icon, TriangleAlertIcon, XIcon } from 'lucide-react'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import type { TaskPatch } from '@/features/raci/raci.operations'
import type { RaciCellValue, RaciRole, RaciTask } from '@/features/raci/raci.types'
import { taskNumber } from '@/features/raci/raci.numbering'
import { describeTaskIssue, getTaskIssues } from '@/features/raci/raci.validation'
import { cn } from '@/lib/utils'
import { RaciCell, ResponsibilityBadge } from './RaciCell'
import { STATUS_CHIP, WARNING_STYLE, statusStyle } from './raci-styles'
import type { SectionOption } from './RaciRow'

interface TaskDetailsPanelProps {
  task: RaciTask
  sectionId: string
  sections: readonly SectionOption[]
  roles: readonly RaciRole[]
  statuses: readonly string[]
  onClose: () => void
  onUpdate: (taskId: string, patch: TaskPatch) => void
  onMove: (taskId: string, sectionId: string) => void
  onAssign: (taskId: string, roleId: string, value: RaciCellValue) => void
  /** Decision authority (E): a role, or `null` for none. */
  onSetDecision: (taskId: string, roleId: string | null) => void
  /** Sets value and E of a cell in one step (cell menu). */
  onSetCell: (taskId: string, roleId: string, value: RaciCellValue, decision: boolean) => void
  onDuplicate: (taskId: string) => void
  onDelete: (taskId: string) => void
}

/** Select value for "no role has decision authority" (Radix items need a non-empty value). */
const NO_DECISION_VALUE = '\u0000none'

export function TaskDetailsPanel(props: TaskDetailsPanelProps) {
  // Remount per task so the title draft never leaks between tasks.
  return <TaskDetails key={props.task.id} {...props} />
}

function TaskDetails({
  task,
  sectionId,
  sections,
  roles,
  statuses,
  onClose,
  onUpdate,
  onMove,
  onAssign,
  onSetDecision,
  onSetCell,
  onDuplicate,
  onDelete,
}: TaskDetailsPanelProps) {
  const [titleDraft, setTitleDraft] = useState(task.title)
  const [syncedTitle, setSyncedTitle] = useState(task.title)
  // Follow title changes made elsewhere (e.g. inline rename in the table).
  if (task.title !== syncedTitle) {
    setSyncedTitle(task.title)
    if (titleDraft.trim() !== task.title) setTitleDraft(task.title)
  }

  const titleEmpty = titleDraft.trim() === ''
  const issues = getTaskIssues(task, roles)
  const statusOptions = statuses.includes(task.status) ? statuses : [...statuses, task.status]
  const sectionTitle = sections.find((section) => section.id === sectionId)?.title

  return (
    <div className="flex h-full flex-col">
      <div className="border-b px-5 pt-4 pb-3">
        <div className="flex items-center gap-2">
          <span
            className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-muted-foreground"
            title={`ID ${task.id}`}
          >
            {taskNumber(task.id)}
          </span>
          <span className={STATUS_CHIP}>
            <span className={cn('size-1.5 shrink-0 rounded-full', statusStyle(statuses, task.status).dot)} aria-hidden />
            <span className="truncate">{task.status}</span>
          </span>
          <Button variant="ghost" size="icon-sm" className="-mr-2 ml-auto" onClick={onClose} aria-label="Details schließen">
            <XIcon />
          </Button>
        </div>
        {/* The title reads as a heading and is edited in place. */}
        <Textarea
          aria-label="Aufgabenbezeichnung"
          rows={1}
          className="-mx-2 mt-1.5 min-h-0 w-[calc(100%+1rem)] resize-none border-transparent bg-transparent px-2 py-1 text-lg leading-snug font-semibold shadow-none hover:border-input md:text-lg dark:bg-transparent"
          value={titleDraft}
          onChange={(event) => {
            setTitleDraft(event.target.value)
            if (event.target.value.trim()) onUpdate(task.id, { title: event.target.value })
          }}
          onKeyDown={(event) => event.key === 'Enter' && event.preventDefault()}
          onBlur={() => setTitleDraft(task.title)}
          aria-invalid={titleEmpty}
        />
        {titleEmpty && <p className="text-xs text-destructive">Die Bezeichnung darf nicht leer sein.</p>}
        {sectionTitle && <p className="mt-0.5 text-xs text-muted-foreground">{sectionTitle}</p>}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {issues.length > 0 && (
          <div className="px-5 pt-4 pb-1">
            <div className={cn('flex items-start gap-2 rounded-md p-2.5 text-sm', WARNING_STYLE)}>
              <TriangleAlertIcon className="mt-0.5 size-4 shrink-0 text-amber-500" aria-hidden />
              <ul>
                {issues.map((issue) => (
                  <li key={issue.kind}>{describeTaskIssue(issue)}</li>
                ))}
              </ul>
            </div>
          </div>
        )}

        <DetailsGroup id="details-group-task" title="Aufgabe">
          <Field id="details-outcome" label="Ergebnis">
            <Textarea
              id="details-outcome"
              rows={2}
              placeholder="Erwartetes Ergebnis der Aufgabe"
              value={task.outcome ?? ''}
              onChange={(event) => onUpdate(task.id, { outcome: event.target.value })}
            />
          </Field>
          <Field id="details-description" label="Beschreibung">
            <Textarea
              id="details-description"
              rows={3}
              placeholder="Optionale Beschreibung"
              value={task.description ?? ''}
              onChange={(event) => onUpdate(task.id, { description: event.target.value })}
            />
          </Field>
        </DetailsGroup>

        <DetailsGroup id="details-group-place" title="Einordnung">
          <Field id="details-section" label="Themenbereich">
            <Select value={sectionId} onValueChange={(next) => onMove(task.id, next)}>
              <SelectTrigger id="details-section" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper">
                {sections.map((section) => (
                  <SelectItem key={section.id} value={section.id}>
                    {section.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field id="details-status" label="Status">
            <Select value={task.status} onValueChange={(status) => onUpdate(task.id, { status })}>
              <SelectTrigger id="details-status" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper">
                {statusOptions.map((status) => (
                  <SelectItem key={status} value={status}>
                    <span className={cn('size-2 shrink-0 rounded-full', statusStyle(statuses, status).dot)} aria-hidden />
                    {status}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </DetailsGroup>

        <DetailsGroup id="details-group-responsibility" title="Verantwortung">
          <Field id="details-decision" label="Entscheidet">
            <Select
              value={task.decisionAuthority ?? NO_DECISION_VALUE}
              onValueChange={(roleId) => onSetDecision(task.id, roleId === NO_DECISION_VALUE ? null : roleId)}
            >
              <SelectTrigger id="details-decision" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper">
                <SelectItem value={NO_DECISION_VALUE}>
                  <span className="inline-flex size-5 items-center justify-center rounded border border-dashed text-[11px] font-bold text-muted-foreground">
                    E
                  </span>
                  Niemand
                </SelectItem>
                {roles.map((role) => (
                  <SelectItem key={role.id} value={role.id}>
                    <ResponsibilityBadge letter="E" />
                    {role.name} ({role.id})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <ul aria-label="Zuordnungen" className="divide-y rounded-lg border">
            {roles.map((role) => (
              <li key={role.id} className="flex items-center justify-between gap-3 py-1 pr-1.5 pl-3">
                <span className="min-w-0 text-sm leading-snug">
                  {role.name} <span className="font-mono text-xs text-muted-foreground">{role.id}</span>
                </span>
                <RaciCell
                  value={task.assignments[role.id] ?? ''}
                  label={`${role.id} (Details)`}
                  roleLabel={`${role.name} (${role.id})`}
                  onChange={(value) => onAssign(task.id, role.id, value)}
                  onSetState={(value, decision) => onSetCell(task.id, role.id, value, decision)}
                  decision={task.decisionAuthority === role.id}
                  decisionHolder={task.decisionAuthority ?? null}
                  onToggleDecision={() =>
                    onSetDecision(task.id, task.decisionAuthority === role.id ? null : role.id)
                  }
                />
              </li>
            ))}
          </ul>
        </DetailsGroup>
      </div>

      <div className="flex gap-2 border-t px-5 py-3">
        <Button variant="outline" onClick={() => onDuplicate(task.id)}>
          <CopyIcon /> Duplizieren
        </Button>
        <Button variant="destructive" className="ml-auto" onClick={() => onDelete(task.id)}>
          <Trash2Icon /> Löschen
        </Button>
      </div>
    </div>
  )
}

/** A titled group of fields in the details panel (Aufgabe, Einordnung, Verantwortung). */
function DetailsGroup({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3 border-t px-5 py-4 first:border-t-0">
      <h3 id={id} className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
        {title}
      </h3>
      {children}
    </section>
  )
}

function Field({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-1.5">
      <Label htmlFor={id} className="text-xs font-normal text-muted-foreground">
        {label}
      </Label>
      {children}
    </div>
  )
}
