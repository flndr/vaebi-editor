import { ChevronRightIcon, PlusIcon, UsersIcon } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { INVOLVEMENTS, RESPONSIBILITY_LETTERS, sectionLetterCounts } from '@/features/raci/raci.roles'
import type { ResponsibilityLetter, RoleStats } from '@/features/raci/raci.roles'
import type { RaciRole, RaciSection } from '@/features/raci/raci.types'
import { cn } from '@/lib/utils'
import { ResponsibilityBadge } from './RaciCell'
import { RoleDistributionBar } from './RoleDistributionBar'
import { INVOLVEMENT_BAR, INVOLVEMENT_LABELS, LETTER_VERBS, SEGMENTED, SEGMENTED_ITEM, heatStyle, letterMeaning } from './raci-styles'

interface RolesViewProps {
  roles: readonly RaciRole[]
  /** The Themenbereiche in scope (all, or the selected one). */
  sections: readonly RaciSection[]
  stats: Readonly<Record<string, RoleStats>>
  /** Opens the page of the role. */
  onSelectRole: (roleId: string) => void
  /** Show the grid per Themenbereich (only useful for more than one). */
  showSections: boolean
  onAddRole: () => void
}

/** Count in the overview: V, A and E tinted like their badges, B and I plain. */
const COUNT_STYLES: Record<ResponsibilityLetter, string> = {
  V: 'bg-rose-100 font-semibold text-rose-700 dark:bg-rose-500/20 dark:text-rose-200',
  A: 'bg-blue-100 font-semibold text-blue-700 dark:bg-blue-500/20 dark:text-blue-200',
  E: 'bg-emerald-100 font-semibold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200',
  B: 'text-muted-foreground',
  I: 'text-muted-foreground',
}

const headClass =
  '[&>th]:border-b [&>th]:bg-muted [&>th]:px-2.5 [&>th]:py-2 [&>th]:font-semibold [&>th]:text-foreground/85'

/**
 * All roles side by side: how many tasks each holds per letter and how it takes part overall, and
 * per Themenbereich who holds a chosen letter. A role opens its profile.
 */
export function RolesView({ roles, sections, stats, onSelectRole, showSections, onAddRole }: RolesViewProps) {
  if (roles.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-10 text-center text-muted-foreground">
        <UsersIcon className="size-8 opacity-60" aria-hidden />
        <p>Noch keine Rollen angelegt.</p>
        <Button variant="outline" size="sm" onClick={onAddRole}>
          <PlusIcon /> Rolle hinzufügen
        </Button>
      </div>
    )
  }

  const usedInvolvements = INVOLVEMENTS.filter(
    (involvement) => involvement !== 'none' && roles.some((role) => (stats[role.id]?.involvement[involvement] ?? 0) > 0),
  )

  return (
    <div className="min-h-0 flex-1 overflow-auto px-5 py-4">
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full border-separate border-spacing-0 text-sm" aria-label="Rollen im Vergleich">
          <thead>
            <tr className={headClass}>
              <th scope="col" className="text-left">
                Rolle
              </th>
              {RESPONSIBILITY_LETTERS.map((letter) => (
                <th key={letter} scope="col" className="w-16 text-center" title={letterMeaning(letter)}>
                  <span className="sr-only">{letterMeaning(letter)}</span>
                  <span aria-hidden className="inline-flex">
                    <ResponsibilityBadge letter={letter} />
                  </span>
                </th>
              ))}
              <th scope="col" className="w-80 text-left">
                Verteilung
              </th>
              <th scope="col" className="w-8">
                <span className="sr-only">Öffnen</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {roles.map((role) => {
              const roleStats = stats[role.id]
              if (!roleStats) return null
              return (
                <tr
                  key={role.id}
                  data-role-id={role.id}
                  onClick={() => onSelectRole(role.id)}
                  className="group cursor-pointer hover:bg-foreground/[0.03] [&>td]:border-b [&:last-child>td]:border-b-0"
                >
                  <td className="px-2.5 py-2">
                    <button
                      type="button"
                      title="Rollenseite öffnen"
                      onClick={(event) => {
                        event.stopPropagation()
                        onSelectRole(role.id)
                      }}
                      className="rounded text-left outline-none group-hover:underline focus-visible:ring-2 focus-visible:ring-ring/50"
                    >
                      <span className="font-medium">{role.name}</span>{' '}
                      <span className="font-mono text-xs text-muted-foreground">{role.id}</span>
                    </button>
                  </td>
                  {RESPONSIBILITY_LETTERS.map((letter) => {
                    const count = roleStats.letters[letter]
                    return (
                      <td key={letter} className="text-center">
                        {count === 0 ? (
                          <span className="text-muted-foreground/60">–</span>
                        ) : (
                          <span
                            className={cn(
                              'inline-flex min-w-8 justify-center rounded px-1.5 py-0.5 tabular-nums',
                              COUNT_STYLES[letter],
                            )}
                          >
                            {count}
                          </span>
                        )}
                      </td>
                    )
                  })}
                  <td className="px-2.5">
                    <div className="flex items-center gap-2">
                      <RoleDistributionBar roleId={role.id} stats={roleStats} className="h-2 flex-1" />
                      <span
                        className="w-16 shrink-0 text-right text-xs text-muted-foreground tabular-nums"
                        title="Aufgaben mit V oder A"
                      >
                        {roleStats.working} mit V/A
                      </span>
                    </div>
                  </td>
                  <td className="pr-2 text-muted-foreground/60 group-hover:text-foreground">
                    <ChevronRightIcon aria-hidden className="size-4" />
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {usedInvolvements.map((involvement) => (
          <span key={involvement} className="inline-flex items-center gap-1.5">
            <span aria-hidden className={cn('inline-block h-2 w-4 rounded-sm', INVOLVEMENT_BAR[involvement])} />
            {INVOLVEMENT_LABELS[involvement]}
          </span>
        ))}
        <span>Balken: jede Aufgabe einmal, nach dem stärksten Kürzel der Rolle</span>
      </p>

      {showSections && <SectionGrid roles={roles} sections={sections} />}
    </div>
  )
}

function SectionGrid({ roles, sections }: { roles: readonly RaciRole[]; sections: readonly RaciSection[] }) {
  const [letter, setLetter] = useState<ResponsibilityLetter>('V')
  const rows = useMemo(() => sectionLetterCounts(sections, roles, letter), [sections, roles, letter])
  if (sections.length === 0) return null

  return (
    <section className="mt-6 flex flex-col gap-2" aria-label="Je Themenbereich">
      <div className="flex flex-wrap items-center gap-3">
        <h3 className="text-sm font-semibold">Je Themenbereich</h3>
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
              aria-label={LETTER_VERBS[option]}
              className={cn(SEGMENTED_ITEM, 'h-7')}
            >
              <ResponsibilityBadge letter={option} /> {LETTER_VERBS[option]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full border-separate border-spacing-0 text-sm" aria-label={`${letterMeaning(letter)} je Themenbereich`}>
          <thead>
            <tr className={headClass}>
              <th scope="col" className="text-left">
                Themenbereich
              </th>
              {roles.map((role) => (
                <th key={role.id} scope="col" className="w-20 text-center text-xs" title={role.name}>
                  {role.id}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ section, counts }) => (
              <tr key={section.id} className="[&>td]:border-b [&:last-child>td]:border-b-0">
                <th scope="row" className="px-2.5 py-1.5 text-left font-normal">
                  <span className="line-clamp-1">{section.title}</span>
                  <span className="text-xs text-muted-foreground">
                    {section.tasks.length} {section.tasks.length === 1 ? 'Aufgabe' : 'Aufgaben'}
                  </span>
                </th>
                {roles.map((role) => {
                  const count = counts[role.id] ?? 0
                  return (
                    <td key={role.id} className="p-0.5 text-center">
                      <div
                        title={`${role.name} (${role.id}): ${count} von ${section.tasks.length} Aufgaben mit ${letter}`}
                        className={cn('rounded py-2 tabular-nums', count === 0 && 'text-muted-foreground/50')}
                        style={heatStyle(letter, count, section.tasks.length)}
                      >
                        {count || '–'}
                      </div>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
