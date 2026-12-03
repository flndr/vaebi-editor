import { useRef } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import { CheckIcon, RotateCcwIcon, TriangleAlertIcon } from 'lucide-react'
import { RaciCell } from '@/components/RaciCell'
import { useCellTooltip } from '@/components/cell-tooltip'
import { useGridNavigation } from '@/components/grid-navigation'
import { useRaciCellShortcuts } from '@/components/raci-shortcuts'
import { STATUS_CHIP, TASK_NUMBER, WARNING_STYLE, statusStyle } from '@/components/raci-styles'
import { Button } from '@/components/ui/button'
import { taskNumber } from '@/features/raci/raci.numbering'
import { NEW_TASK_TITLE, setAssignment, setCellState, toggleDecisionAuthority } from '@/features/raci/raci.operations'
import type { RaciCellValue, RaciDocument, RaciRole, RaciTask } from '@/features/raci/raci.types'
import { describeTaskIssue, getTaskIssues } from '@/features/raci/raci.validation'
import { getDefaultTaskStatus, getTaskStatuses } from '@/features/raci/raci.workflow'
import { useLayout } from '@/hooks/use-layout'
import { cn } from '@/lib/utils'
import { CARD } from './blocks'
import { useLang } from './i18n'
import { PLAYGROUND_START, SAMPLE, playgroundChanges, updatePlayground } from './sample'

const ROLES = SAMPLE.roles
const STATUSES = getTaskStatuses(SAMPLE)
const DEFAULT_STATUS = getDefaultTaskStatus(SAMPLE)
const SECTION = SAMPLE.sections[0]!

/** Cells on phones, as in the editor's stacked rows. */
const PHONE_CELL = 'h-11 w-full min-w-0 bg-foreground/[0.04] px-0 active:bg-foreground/[0.08]'

/** What a cell does to the tasks: the editor's own operations. */
interface CellActions {
  assign: (taskId: string, roleId: string, value: RaciCellValue) => void
  setState: (taskId: string, roleId: string, value: RaciCellValue, decision: boolean) => void
  toggleDecision: (taskId: string, roleId: string) => void
}

/** One cell of the playground: the editor's cell with its menu, tooltip and shortcuts. */
function Cell({ task, role, actions, appearance, inGrid, className }: {
  task: RaciTask
  role: RaciRole
  actions: CellActions
  appearance?: 'badges' | 'letters'
  inGrid?: boolean
  className?: string
}) {
  return (
    <RaciCell
      inGrid={inGrid}
      appearance={appearance}
      className={className}
      value={task.assignments[role.id] ?? ''}
      label={`${role.id} für „${task.title}“`}
      roleLabel={`${role.name} (${role.id})`}
      onChange={(value) => actions.assign(task.id, role.id, value)}
      onSetState={(value, decision) => actions.setState(task.id, role.id, value, decision)}
      decision={task.decisionAuthority === role.id}
      decisionHolder={task.decisionAuthority ?? null}
      onToggleDecision={() => actions.toggleDecision(task.id, role.id)}
    />
  )
}

/** Number, status, title, Ergebnis and the rule check of a task. */
function TaskInfo({ task }: { task: RaciTask }) {
  const issues = getTaskIssues(task, ROLES)
  const isNew = task.title === NEW_TASK_TITLE
  const showStatus = task.status !== undefined && task.status !== DEFAULT_STATUS
  return (
    <div className="grid min-w-0 grid-cols-[34px_minmax(0,1fr)] content-start gap-x-2 gap-y-0.5 text-left">
      <span className={cn(TASK_NUMBER, 'pt-0.75')}>{taskNumber(task.id)}</span>
      <div className="min-w-0">
        {showStatus && (
          <span className={cn(STATUS_CHIP, 'mb-0.5')} lang="de">
            <span aria-hidden className={cn('size-1.5 rounded-full', statusStyle(STATUSES, task.status!).dot)} />
            {task.status}
          </span>
        )}
        <div lang="de" className={cn('text-[14.5px] leading-snug font-medium', isNew && 'font-normal text-muted-foreground italic')}>
          {task.title}
        </div>
        {task.outcome && (
          <div lang="de" className="text-[12.5px] leading-snug font-normal text-muted-foreground">
            {task.outcome}
          </div>
        )}
        <div lang="de" className="mt-1.5 flex flex-wrap gap-1">
          {issues.length > 0 ? (
            issues.map((issue) => (
              <span key={issue.kind} className={cn(WARNING_STYLE, 'inline-flex items-center gap-1.25 rounded-full px-2.25 py-0.5 text-xs font-normal')}>
                <TriangleAlertIcon aria-hidden className="size-3.25 shrink-0" />
                {describeTaskIssue(issue)}
              </span>
            ))
          ) : (
            <span className="inline-flex items-center gap-1.25 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              <CheckIcon aria-hidden className="size-3.25" />
              Passt
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

function SectionChip() {
  const lang = useLang()
  return (
    <span className="flex items-center gap-2.5 text-[14.5px] font-semibold">
      <span className="rounded-[5px] bg-blue-100 px-1.75 text-xs text-blue-700 dark:bg-blue-500/20 dark:text-blue-200">1</span>
      <span lang="de">{SECTION.title}</span>
      <span className="rounded-full bg-muted px-2 text-xs font-medium text-muted-foreground">{lang === 'de' ? 'Ausschnitt' : 'excerpt'}</span>
    </span>
  )
}

/** Tablet and desktop: a table like the editor's, one tab stop, arrow keys between the cells. */
function PlayTable({ tasks, actions, dense }: { tasks: readonly RaciTask[]; actions: CellActions; dense: boolean }) {
  const lang = useLang()
  const ref = useRef<HTMLDivElement>(null)
  useGridNavigation(ref)
  return (
    <div ref={ref} className="overflow-x-auto">
      <table
        aria-label={lang === 'de' ? 'Ausschnitt der Verantwortungsmatrix' : 'Part of the responsibility matrix'}
        className="w-full min-w-170 table-fixed border-collapse"
      >
        <colgroup>
          <col className="w-[34%]" />
          {ROLES.map((role) => (
            <col key={role.id} />
          ))}
        </colgroup>
        <thead>
          <tr className="border-b bg-muted/50">
            <th scope="col" className="py-2.5 pl-4.5 text-left text-sm font-semibold">
              {lang === 'de' ? 'Aufgabe' : 'Task'}
            </th>
            {ROLES.map((role) => (
              <th key={role.id} scope="col" title={role.name} className="min-w-0 px-1 py-2.5 text-center font-normal">
                <b className="block text-[13px]">{role.id}</b>
                <small lang="de" className="block truncate text-[11px] text-muted-foreground">
                  {role.name}
                </small>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr className="border-b">
            <th scope="rowgroup" colSpan={ROLES.length + 1} className="px-4.5 py-2.5 text-left font-normal">
              <SectionChip />
            </th>
          </tr>
          {tasks.map((task) => (
            <tr key={task.id} className="border-b last:border-b-0">
              <th scope="row" className="py-3 pr-3 pl-4.5 align-top font-normal">
                <TaskInfo task={task} />
              </th>
              {ROLES.map((role) => (
                <td key={role.id} className="px-0.5 text-center">
                  <Cell task={task} role={role} actions={actions} inGrid className={dense ? 'h-10 min-w-10' : undefined} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** Phones: one block per task with a cell per role, as in the editor's stacked rows. */
function PlayBlocks({ tasks, actions }: { tasks: readonly RaciTask[]; actions: CellActions }) {
  const lang = useLang()
  return (
    <div role="group" aria-label={lang === 'de' ? 'Ausschnitt der Verantwortungsmatrix' : 'Part of the responsibility matrix'}>
      <div className="border-b px-3.5 py-2.5">
        <SectionChip />
      </div>
      <ul>
        {tasks.map((task) => (
          <li key={task.id} className="border-b px-3.5 pt-3.5 pb-3">
            <TaskInfo task={task} />
            <div className="mt-2 grid grid-cols-7 gap-1">
              {ROLES.map((role) => (
                <div key={role.id} className="flex min-w-0 flex-col items-center gap-0.5">
                  <span aria-hidden className="text-[10px] font-semibold tracking-wide text-muted-foreground">
                    {role.id}
                  </span>
                  <Cell task={task} role={role} actions={actions} appearance="letters" className={PHONE_CELL} />
                </div>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

/**
 * A slice of the sample to try the editor in the page: the editor's own cells (menu with
 * Zuordnung, Kombinationen and Entscheidungsbefugnis, letter keys, tooltip). The rule check and the
 * sentences below come from the editor too.
 */
export function Playground({ tasks, onChange }: { tasks: readonly RaciTask[]; onChange: Dispatch<SetStateAction<RaciTask[]>> }) {
  const lang = useLang()
  const layout = useLayout()
  const container = useRef<HTMLDivElement>(null)
  useRaciCellShortcuts()
  useCellTooltip(container)
  const changes = playgroundChanges(tasks)
  const changeCount = changes.reduce((sum, entry) => sum + entry.sentences.length, 0)

  const apply = (operation: (doc: RaciDocument) => RaciDocument) => onChange((current) => updatePlayground(current, operation))
  const actions: CellActions = {
    assign: (taskId, roleId, value) => apply((doc) => setAssignment(doc, taskId, roleId, value)),
    setState: (taskId, roleId, value, decision) => apply((doc) => setCellState(doc, taskId, roleId, value, decision)),
    toggleDecision: (taskId, roleId) => apply((doc) => toggleDecisionAuthority(doc, taskId, roleId)),
  }

  return (
    <div ref={container} id="ausprobieren" className={cn(CARD, 'mt-8 scroll-mt-20 overflow-hidden')} aria-labelledby="play-title">
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3 border-b px-4.5 py-4">
        <div>
          <h3 id="play-title" className="font-semibold">
            {lang === 'de' ? 'Ausprobieren – direkt in der Matrix' : 'Try it – right in the matrix'}
          </h3>
          <p className="mt-0.5 max-w-160 text-[13px] text-muted-foreground">
            {lang === 'de'
              ? 'Eine Zelle anklicken und im Menü eine Zuordnung oder Kombination wählen – wie im Editor. Oder auf eine Zelle zeigen und V, A, E, B, I oder - tippen; V und A schnell nacheinander ergibt V/A.'
              : 'Click a cell and pick an assignment or combination from its menu – just like in the editor. Or point at a cell and type V, A, E, B, I or -; V and A in quick succession give V/A.'}
          </p>
        </div>
        <Button variant="ghost" size="sm" onClick={() => onChange([...PLAYGROUND_START])}>
          <RotateCcwIcon aria-hidden />
          {lang === 'de' ? 'Zurücksetzen' : 'Reset'}
        </Button>
      </div>

      {layout === 'phone' ? (
        <PlayBlocks tasks={tasks} actions={actions} />
      ) : (
        <PlayTable tasks={tasks} actions={actions} dense={layout === 'tablet'} />
      )}

      <div className="grid items-start gap-x-6 gap-y-3 border-t bg-muted/40 p-4.5 md:grid-cols-[minmax(0,1fr)_auto]">
        <div>
          <h4 className="mb-2 flex items-center gap-2 text-[13px] font-semibold">
            {lang === 'de' ? 'Geändert gegenüber dem Beispiel' : 'Changed compared with the sample'}
            <span className="rounded-full bg-muted px-2 text-xs font-medium text-muted-foreground ring-1 ring-border ring-inset">
              {changeCount}
            </span>
          </h4>
          <div aria-live="polite" className="grid gap-2.5 text-sm">
            {changes.length === 0 ? (
              <p className="text-muted-foreground">
                {lang === 'de'
                  ? 'Noch nichts geändert – eine Zelle anklicken und ein Kürzel wählen.'
                  : 'Nothing changed yet – click a cell and pick a letter.'}
              </p>
            ) : (
              changes.map(({ task, sentences }) => (
                <div key={task.id} lang="de">
                  <p className="flex items-baseline gap-2 text-[13px] font-semibold">
                    <span className={TASK_NUMBER}>{taskNumber(task.id)}</span>
                    {task.title}
                  </p>
                  <ul className="mt-1 grid gap-1">
                    {sentences.map((sentence) => (
                      <li key={sentence} className="flex gap-2">
                        <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-blue-400" />
                        {sentence}
                      </li>
                    ))}
                  </ul>
                </div>
              ))
            )}
          </div>
        </div>
        <p className="max-w-88 text-[12.5px] text-muted-foreground">
          {lang === 'de'
            ? 'Menü, Prüfung und Sätze stammen aus dem Editor – genau so setzt er Kürzel, meldet Lücken und vergleicht Versionen.'
            : 'Menu, checks and sentences come straight from the editor (in German) – this is how it sets letters, reports gaps and compares versions.'}
        </p>
      </div>
    </div>
  )
}
