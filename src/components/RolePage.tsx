import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import { Fragment, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { RESPONSIBILITY_LETTERS, holdersOf, roleSectionCounts, roleTasksByLetter } from '@/features/raci/raci.roles'
import type { ResponsibilityLetter, RoleStats, RoleTaskEntry } from '@/features/raci/raci.roles'
import { sectionNumber, taskNumber } from '@/features/raci/raci.numbering'
import type { RaciRole, RaciSection } from '@/features/raci/raci.types'
import { cn } from '@/lib/utils'
import { ResponsibilityBadge } from './RaciCell'
import { RoleDistributionBar } from './RoleDistributionBar'
import { LETTER_VERBS, SEGMENTED, SEGMENTED_ITEM, TASK_NUMBER, heatStyle, letterMeaning } from './raci-styles'

interface RolePageProps {
  role: RaciRole
  roles: readonly RaciRole[]
  stats: RoleStats
  /** The Themenbereiche in scope (all, or the selected one). */
  sections: readonly RaciSection[]
  /** Show the counts per Themenbereich (only useful for more than one). */
  showSections: boolean
  onSelectRole: (roleId: string) => void
  /** Shows the task in the matrix. */
  onOpenTask: (taskId: string) => void
}

const headClass =
  '[&>th]:border-b [&>th]:bg-muted [&>th]:px-2.5 [&>th]:py-2 [&>th]:font-semibold [&>th]:text-foreground/85'

/**
 * One role on a page of its own: its counts per letter, how much it works on, per Themenbereich
 * which letters it holds, and its tasks per letter – each with the roles holding V, A and E there.
 */
export function RolePage(props: RolePageProps) {
  // Remount per role so the chosen tab starts fresh.
  return <RolePageContent key={props.role.id} {...props} />
}

function RolePageContent({ role, roles, stats, sections, showSections, onSelectRole, onOpenTask }: RolePageProps) {
  const byLetter = useMemo(() => roleTasksByLetter(sections, role.id), [sections, role.id])
  const [letter, setLetter] = useState<ResponsibilityLetter>(
    () => RESPONSIBILITY_LETTERS.find((candidate) => byLetter[candidate].length > 0) ?? 'V',
  )
  const index = roles.findIndex((candidate) => candidate.id === role.id)
  const previous = index > 0 ? roles[index - 1] : undefined
  const next = index < roles.length - 1 ? roles[index + 1] : undefined

  return (
    <div className="min-h-0 flex-1 overflow-auto px-5 py-4">
      <div className="flex flex-wrap items-start gap-x-6 gap-y-3">
        <p className="min-w-0 flex-1 basis-80 text-sm text-muted-foreground">
          {role.description || 'Keine Rollenbeschreibung.'}
        </p>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={!previous}
            onClick={() => previous && onSelectRole(previous.id)}
            aria-label={previous ? `Vorherige Rolle: ${previous.name}` : 'Vorherige Rolle'}
          >
            <ChevronLeftIcon /> {previous?.id ?? ''}
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={!next}
            onClick={() => next && onSelectRole(next.id)}
            aria-label={next ? `Nächste Rolle: ${next.name}` : 'Nächste Rolle'}
          >
            {next?.id ?? ''} <ChevronRightIcon />
          </Button>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-end gap-x-8 gap-y-4">
        <ul className="flex gap-2" aria-label="Aufgaben je Kürzel">
          {RESPONSIBILITY_LETTERS.map((held) => (
            <li
              key={held}
              aria-label={`${LETTER_VERBS[held]} (${held}): ${stats.letters[held]}`}
              className={cn(
                'flex w-24 flex-col items-center gap-1 rounded-lg border py-2.5',
                stats.letters[held] === 0 && 'opacity-45',
              )}
            >
              <ResponsibilityBadge letter={held} />
              <span className="text-xl leading-none font-semibold tabular-nums">{stats.letters[held]}</span>
              <span className="text-xs text-muted-foreground">{LETTER_VERBS[held]}</span>
            </li>
          ))}
        </ul>
        <div className="min-w-64 flex-1 pb-1">
          <p className="mb-1.5 text-sm text-muted-foreground" data-testid="role-working">
            Arbeitet an <b className="font-semibold text-foreground">{stats.working}</b> von {stats.total}{' '}
            {stats.total === 1 ? 'Aufgabe' : 'Aufgaben'} mit (V oder A)
          </p>
          <RoleDistributionBar roleId={role.id} stats={stats} className="h-2.5" />
        </div>
      </div>

      {showSections && sections.length > 1 && <SectionCounts role={role} sections={sections} />}

      <section className="mt-6 flex flex-col gap-2" aria-label="Aufgaben der Rolle">
        <div className="flex flex-wrap items-center gap-3">
          <h3 className="text-sm font-semibold">Aufgaben</h3>
          <ToggleGroup
            type="single"
            size="sm"
            spacing={0}
            className={cn(SEGMENTED, 'flex-wrap')}
            value={letter}
            onValueChange={(value) => value && setLetter(value as ResponsibilityLetter)}
            aria-label="Kürzel"
          >
            {RESPONSIBILITY_LETTERS.map((option) => (
              <ToggleGroupItem
                key={option}
                value={option}
                disabled={byLetter[option].length === 0}
                className={cn(SEGMENTED_ITEM, 'h-7')}
              >
                <ResponsibilityBadge letter={option} /> {LETTER_VERBS[option]}
                <span className="text-muted-foreground tabular-nums">{byLetter[option].length}</span>
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
        {byLetter[letter].length === 0 ? (
          <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
            Keine Aufgaben mit {letter}.
          </p>
        ) : (
          <TaskTable roleId={role.id} roles={roles} entries={byLetter[letter]} letter={letter} onOpenTask={onOpenTask} />
        )}
      </section>
    </div>
  )
}

function SectionCounts({ role, sections }: { role: RaciRole; sections: readonly RaciSection[] }) {
  const rows = useMemo(() => roleSectionCounts(sections, role.id), [sections, role.id])
  return (
    <section className="mt-6 flex flex-col gap-2" aria-label="Je Themenbereich">
      <h3 className="text-sm font-semibold">Je Themenbereich</h3>
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full border-separate border-spacing-0 text-sm" aria-label={`${role.id} je Themenbereich`}>
          <thead>
            <tr className={headClass}>
              <th scope="col" className="text-left">
                Themenbereich
              </th>
              {RESPONSIBILITY_LETTERS.map((letter) => (
                <th key={letter} scope="col" className="w-24 text-center" title={letterMeaning(letter)}>
                  <span className="sr-only">{letterMeaning(letter)}</span>
                  <span aria-hidden className="inline-flex">
                    <ResponsibilityBadge letter={letter} />
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ section, letters }) => (
              <tr key={section.id} className="[&>td]:border-b [&>th]:border-b [&:last-child>*]:border-b-0">
                <th scope="row" className="px-2.5 py-1.5 text-left font-normal">
                  <span className="line-clamp-1">{section.title}</span>
                  <span className="text-xs text-muted-foreground">
                    {section.tasks.length} {section.tasks.length === 1 ? 'Aufgabe' : 'Aufgaben'}
                  </span>
                </th>
                {RESPONSIBILITY_LETTERS.map((letter) => (
                  <td key={letter} className="p-0.5 text-center">
                    <div
                      title={`${letters[letter]} von ${section.tasks.length} Aufgaben mit ${letter}`}
                      className={cn('rounded py-2 tabular-nums', letters[letter] === 0 && 'text-muted-foreground/50')}
                      style={heatStyle(letter, letters[letter], section.tasks.length)}
                    >
                      {letters[letter] || '–'}
                    </div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

/** Role IDs as small chips; the role of the page stands out. */
function Holders({ ids, roleId }: { ids: readonly string[]; roleId: string }) {
  if (ids.length === 0) return <span className="text-muted-foreground/60">–</span>
  return (
    <span className="flex flex-wrap gap-1">
      {ids.map((id) => (
        <span
          key={id}
          className={cn(
            'rounded px-1.5 py-0.5 font-mono text-xs',
            id === roleId ? 'bg-foreground/10 font-semibold text-foreground' : 'text-muted-foreground',
          )}
        >
          {id}
        </span>
      ))}
    </span>
  )
}

function TaskTable({
  roleId,
  roles,
  entries,
  letter,
  onOpenTask,
}: {
  roleId: string
  roles: readonly RaciRole[]
  entries: readonly RoleTaskEntry[]
  letter: ResponsibilityLetter
  onOpenTask: (taskId: string) => void
}) {
  const groups = useMemo(() => {
    const bySection = new Map<string, { section: RaciSection; entries: RoleTaskEntry[] }>()
    for (const entry of entries) {
      const group = bySection.get(entry.section.id)
      if (group) group.entries.push(entry)
      else bySection.set(entry.section.id, { section: entry.section, entries: [entry] })
    }
    return [...bySection.values()]
  }, [entries])

  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full border-separate border-spacing-0 text-sm" aria-label={`Aufgaben mit ${letter}`}>
        <thead>
          <tr className={headClass}>
            <th scope="col" className="text-left">
              Aufgabe
            </th>
            <th scope="col" className="w-28 text-center">
              {roleId}
            </th>
            <th scope="col" className="w-36 text-left">
              Verantwortet (V)
            </th>
            <th scope="col" className="w-60 text-left">
              Führt aus (A)
            </th>
            <th scope="col" className="w-32 text-left">
              Entscheidet (E)
            </th>
          </tr>
        </thead>
        <tbody>
          {groups.map(({ section, entries: sectionEntries }, groupIndex) => (
            <Fragment key={section.id}>
              <tr>
                <th
                  scope="colgroup"
                  colSpan={5}
                  className="border-b bg-muted/50 px-2.5 py-1.5 text-left text-xs font-medium tracking-wide text-muted-foreground uppercase"
                >
                  {sectionNumber(section.id, groupIndex)} {section.title}{' '}
                  <span className="font-normal normal-case">· {sectionEntries.length}</span>
                </th>
              </tr>
              {sectionEntries.map(({ task, letters }) => (
                <tr
                  key={task.id}
                  data-role-task={task.id}
                  onClick={() => onOpenTask(task.id)}
                  className="cursor-pointer align-top hover:bg-foreground/[0.03] [&>td]:border-b"
                >
                  <td className="px-2.5 py-2">
                    <div className="grid grid-cols-[2.5rem_minmax(0,1fr)] items-baseline">
                      <span className={TASK_NUMBER}>{taskNumber(task.id)}</span>
                      <button
                        type="button"
                        title="In der Tabelle anzeigen"
                        onClick={(event) => {
                          event.stopPropagation()
                          onOpenTask(task.id)
                        }}
                        className="justify-self-start rounded text-left outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/50"
                      >
                        {task.title}
                      </button>
                      {task.outcome && (
                        <p className="col-start-2 mt-0.5 text-xs whitespace-pre-line text-muted-foreground">{task.outcome}</p>
                      )}
                    </div>
                  </td>
                  <td className="py-2 text-center">
                    <span className="inline-flex gap-1">
                      {letters.map((held) => (
                        <ResponsibilityBadge key={held} letter={held} />
                      ))}
                    </span>
                  </td>
                  <td className="px-2.5 py-2">
                    <Holders ids={holdersOf(task, roles, 'V')} roleId={roleId} />
                  </td>
                  <td className="px-2.5 py-2">
                    <Holders ids={holdersOf(task, roles, 'A')} roleId={roleId} />
                  </td>
                  <td className="px-2.5 py-2">
                    <Holders ids={holdersOf(task, roles, 'E')} roleId={roleId} />
                  </td>
                </tr>
              ))}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  )
}
