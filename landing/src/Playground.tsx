import { useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { CheckIcon, RotateCcwIcon, TriangleAlertIcon } from 'lucide-react'
import { PlainLetter, ResponsibilityBadge, ValueBadges } from '@/components/RaciCell'
import {
  SEGMENTED,
  SEGMENTED_ITEM,
  STATUS_CHIP,
  TASK_NUMBER,
  WARNING_STYLE,
  letterMeaning,
  lettersOf,
  statusStyle,
} from '@/components/raci-styles'
import { Button } from '@/components/ui/button'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { taskNumber } from '@/features/raci/raci.numbering'
import { NEW_TASK_TITLE } from '@/features/raci/raci.operations'
import { RACI_LABELS } from '@/features/raci/raci.types'
import type { RaciTask } from '@/features/raci/raci.types'
import { describeTaskIssue, getTaskIssues } from '@/features/raci/raci.validation'
import { getDefaultTaskStatus, getTaskStatuses } from '@/features/raci/raci.workflow'
import { useLayout } from '@/hooks/use-layout'
import { cn } from '@/lib/utils'
import { CARD } from './blocks'
import { useLang } from './i18n'
import { TOOLS, applyTool } from './playground'
import type { Tool } from './playground'
import { PLAYGROUND_START, SAMPLE, playgroundChanges } from './sample'

const ROLES = SAMPLE.roles
const STATUSES = getTaskStatuses(SAMPLE)
const DEFAULT_STATUS = getDefaultTaskStatus(SAMPLE)
const SECTION = SAMPLE.sections[0]!

/** Names of the tools, as the letters are named in the editor. */
const TOOL_LABELS: Record<Tool, string> = {
  V: `V – ${letterMeaning('V')}`,
  A: `A – ${letterMeaning('A')}`,
  E: `E – ${letterMeaning('E')}`,
  B: `B – ${letterMeaning('B')}`,
  I: `I – ${letterMeaning('I')}`,
  clear: RACI_LABELS[''],
}

/** Keys on a focused cell, as in the editor: the letters, „-“, Backspace and Delete clear. */
function toolForKey(key: string): Tool | null {
  const upper = key.toUpperCase()
  if ((TOOLS as readonly string[]).includes(upper)) return upper as Tool
  return key === '-' || key === 'Backspace' || key === 'Delete' ? 'clear' : null
}

/**
 * A slice of the sample to try the editor in the page: pick a letter, click cells (or type the
 * letters on a focused cell). The rule check and the sentences below come from the editor itself.
 */
export function Playground({ tasks, onChange }: { tasks: readonly RaciTask[]; onChange: (tasks: RaciTask[]) => void }) {
  const lang = useLang()
  const phone = useLayout() === 'phone'
  const [tool, setTool] = useState<Tool>('V')
  const [focus, setFocus] = useState({ row: 0, col: 0 })
  const grid = useRef<HTMLDivElement>(null)
  const changes = playgroundChanges(tasks)
  const changeCount = changes.reduce((sum, entry) => sum + entry.sentences.length, 0)

  const apply = (row: number, col: number, using: Tool) => {
    const task = tasks[row]!
    const next = applyTool(task, ROLES[col]!.id, using)
    if (next !== task) onChange(tasks.map((other, index) => (index === row ? next : other)))
  }

  const moveTo = (row: number, col: number) => {
    const target = { row: Math.max(0, Math.min(tasks.length - 1, row)), col: Math.max(0, Math.min(ROLES.length - 1, col)) }
    setFocus(target)
    grid.current?.querySelector<HTMLElement>(`[data-cell="${target.row}-${target.col}"]`)?.focus()
  }

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, row: number, col: number) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const moves: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }
    const move = moves[event.key]
    if (move) {
      event.preventDefault()
      moveTo(row + move[0], col + move[1])
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault()
      moveTo(row, event.key === 'Home' ? 0 : ROLES.length - 1)
    } else {
      const using = toolForKey(event.key)
      if (!using) return
      event.preventDefault()
      apply(row, col, using)
    }
  }

  return (
    <div id="ausprobieren" className={cn(CARD, 'mt-8 scroll-mt-20 overflow-hidden')} aria-labelledby="play-title">
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3 border-b px-4.5 py-4">
        <div>
          <h3 id="play-title" className="font-semibold">
            {lang === 'de' ? 'Ausprobieren – direkt in der Matrix' : 'Try it – right in the matrix'}
          </h3>
          <p className="mt-0.5 max-w-160 text-[13px] text-muted-foreground">
            {lang === 'de'
              ? 'Kürzel wählen, dann in Zellen klicken. Oder eine Zelle fokussieren und V, A, E, B, I oder - tippen; Pfeiltasten wechseln die Zelle.'
              : 'Pick a letter, then click cells. Or focus a cell and type V, A, E, B, I or -; arrow keys move between cells.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <span id="tool-label" className="text-[12.5px] text-muted-foreground">
            {lang === 'de' ? 'Kürzel' : 'Letter'}
          </span>
          <ToggleGroup
            type="single"
            size="sm"
            spacing={0}
            className={SEGMENTED}
            value={tool}
            onValueChange={(value) => value && setTool(value as Tool)}
            aria-labelledby="tool-label"
          >
            {TOOLS.map((option) => (
              <ToggleGroupItem
                key={option}
                value={option}
                aria-label={TOOL_LABELS[option]}
                title={TOOL_LABELS[option]}
                className={cn(SEGMENTED_ITEM, '!px-1.5 min-w-9')}
              >
                {option === 'clear' ? <span aria-hidden>–</span> : <ResponsibilityBadge letter={option} />}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <Button variant="ghost" size="sm" onClick={() => onChange([...PLAYGROUND_START])}>
            <RotateCcwIcon aria-hidden />
            {lang === 'de' ? 'Zurücksetzen' : 'Reset'}
          </Button>
        </div>
      </div>

      <div
        ref={grid}
        role="group"
        aria-label={lang === 'de' ? 'Ausschnitt der Verantwortungsmatrix' : 'Part of the responsibility matrix'}
        className={cn(
          'grid',
          phone
            ? 'grid-cols-[repeat(7,minmax(0,1fr))] gap-x-1 px-3.5'
            : 'grid-cols-[minmax(220px,2.2fr)_repeat(7,minmax(46px,1fr))] lg:grid-cols-[minmax(300px,3.2fr)_repeat(7,minmax(52px,1fr))]',
        )}
      >
        {!phone && (
          <>
            <div className="flex items-center border-b bg-muted/50 py-2.5 pl-4.5 text-sm font-semibold">
              {lang === 'de' ? 'Aufgabe' : 'Task'}
            </div>
            {ROLES.map((role) => (
              <div key={role.id} title={role.name} className="min-w-0 border-b bg-muted/50 px-1.5 py-2.5 text-center">
                <b className="block text-[13px]">{role.id}</b>
                <small className="block truncate text-[11px] text-muted-foreground">{role.name}</small>
              </div>
            ))}
          </>
        )}
        <div className={cn('col-span-full flex items-center gap-2.5 border-b py-2.5 text-[14.5px] font-semibold', phone ? '-mx-3.5 px-3.5' : 'px-4.5')}>
          <span className="rounded-[5px] bg-blue-100 px-1.75 text-xs text-blue-700 dark:bg-blue-500/20 dark:text-blue-200">1</span>
          <span lang="de">{SECTION.title}</span>
          <span className="rounded-full bg-muted px-2 text-xs font-medium text-muted-foreground">
            {lang === 'de' ? 'Ausschnitt' : 'excerpt'}
          </span>
        </div>
        {tasks.map((task, row) => (
          <TaskRow
            key={task.id}
            task={task}
            row={row}
            phone={phone}
            focus={focus}
            onFocusCell={(col) => setFocus({ row, col })}
            onCell={(col) => apply(row, col, tool)}
            onKeyDown={onKeyDown}
          />
        ))}
      </div>

      <div className="grid items-start gap-x-6 gap-y-3 bg-muted/40 p-4.5 md:grid-cols-[minmax(0,1fr)_auto]">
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
                  ? 'Noch nichts geändert – Kürzel wählen und in eine Zelle klicken.'
                  : 'Nothing changed yet – pick a letter and click a cell.'}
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
            ? 'Prüfung und Sätze stammen wörtlich aus dem Editor – genau so meldet er Lücken und vergleicht Versionen.'
            : 'Checks and sentences are taken verbatim from the editor (in German) – this is how it reports gaps and compares versions.'}
        </p>
      </div>
    </div>
  )
}

function TaskRow({
  task,
  row,
  phone,
  focus,
  onFocusCell,
  onCell,
  onKeyDown,
}: {
  task: RaciTask
  row: number
  phone: boolean
  focus: { row: number; col: number }
  onFocusCell: (col: number) => void
  onCell: (col: number) => void
  onKeyDown: (event: KeyboardEvent<HTMLButtonElement>, row: number, col: number) => void
}) {
  const lang = useLang()
  const issues = getTaskIssues(task, ROLES)
  const isNew = task.title === NEW_TASK_TITLE
  const showStatus = task.status !== undefined && task.status !== DEFAULT_STATUS
  return (
    <>
      <div
        className={cn(
          'grid min-w-0 grid-cols-[34px_minmax(0,1fr)] content-start gap-x-2 gap-y-0.5',
          phone ? 'col-span-full -mx-3.5 px-3.5 pt-3.5 pb-1.5' : 'border-b py-3 pr-3 pl-4.5',
        )}
      >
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
            <div lang="de" className="text-[12.5px] leading-snug text-muted-foreground">
              {task.outcome}
            </div>
          )}
          <div lang="de" className="mt-1.5 flex flex-wrap gap-1">
            {issues.length > 0 ? (
              issues.map((issue) => (
                <span key={issue.kind} className={cn(WARNING_STYLE, 'inline-flex items-center gap-1.25 rounded-full px-2.25 py-0.5 text-xs')}>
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
      {ROLES.map((role, col) => {
        const letters = lettersOf(task.assignments[role.id] ?? '', task.decisionAuthority === role.id)
        const what = letters.length ? letters.join(' ') : lang === 'de' ? 'leer' : 'empty'
        return (
          <button
            key={role.id}
            type="button"
            data-cell={`${row}-${col}`}
            tabIndex={focus.row === row && focus.col === col ? 0 : -1}
            aria-label={`${taskNumber(task.id)} ${task.title} – ${role.name} (${role.id}): ${what}`}
            onFocus={() => onFocusCell(col)}
            onClick={() => onCell(col)}
            onKeyDown={(event) => onKeyDown(event, row, col)}
            className={cn(
              'group/cell flex min-w-0 cursor-pointer flex-col items-center gap-1 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
              phone ? 'min-h-13 justify-start rounded-md pt-0.5' : 'min-h-14 justify-center border-b hover:bg-muted/70',
            )}
          >
            {phone && <span className="text-[10.5px] font-semibold text-muted-foreground">{role.id}</span>}
            {phone ? (
              <span className="flex min-h-8.5 w-full items-center justify-center gap-0.5 rounded-md bg-muted/70">
                {letters.map((letter) => (
                  <PlainLetter key={letter} letter={letter} className="text-sm" />
                ))}
              </span>
            ) : letters.length ? (
              <ValueBadges value={task.assignments[role.id] ?? ''} decision={task.decisionAuthority === role.id} />
            ) : (
              <span className="size-5 rounded group-hover/cell:outline-1 group-hover/cell:-outline-offset-1 group-hover/cell:outline-muted-foreground/40 group-hover/cell:outline-dashed" />
            )}
          </button>
        )
      })}
      {phone && <div aria-hidden className="col-span-full -mx-3.5 h-2 border-b" />}
    </>
  )
}
