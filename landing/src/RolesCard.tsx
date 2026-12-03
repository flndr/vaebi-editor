import { ResponsibilityBadge } from '@/components/RaciCell'
import { RoleDistributionBar } from '@/components/RoleDistributionBar'
import { INVOLVEMENT_BAR, INVOLVEMENT_LABELS, involvementLines } from '@/components/raci-styles'
import { INVOLVEMENTS, RESPONSIBILITY_LETTERS } from '@/features/raci/raci.roles'
import type { RaciTask } from '@/features/raci/raci.types'
import { cn } from '@/lib/utils'
import { CARD } from './blocks'
import { useLang } from './i18n'
import { PLAYGROUND_START, SAMPLE, sampleRoleStats } from './sample'

/** Every role of the sample with its letters and distribution bar – including the playground's changes. */
export function RolesCard({ tasks }: { tasks: readonly RaciTask[] }) {
  const lang = useLang()
  const { stats, total } = sampleRoleStats(tasks)
  const changed = tasks !== PLAYGROUND_START && tasks.some((task, index) => task !== PLAYGROUND_START[index])
  const sections = SAMPLE.sections.length
  return (
    <div className={cn(CARD, 'mt-10 overflow-hidden')}>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b px-4.5 py-3.5 text-[13px] text-muted-foreground">
        <b className="text-[15px] font-semibold text-foreground">{lang === 'de' ? 'Rollen im Beispiel' : 'Roles in the sample'}</b>
        <span>
          {lang === 'de'
            ? `${SAMPLE.roles.length} Rollen · ${sections} Themenbereiche · ${total} Aufgaben · V/A zählt bei V und bei A${changed ? ' · mit Ihren Änderungen von oben' : ''}`
            : `${SAMPLE.roles.length} roles · ${sections} sections · ${total} tasks · V/A counts for V and for A${changed ? ' · includes your changes above' : ''}`}
        </span>
      </div>
      <ul>
        {SAMPLE.roles.map((role) => {
          const roleStats = stats[role.id]!
          return (
            <li
              key={role.id}
              className="grid items-center gap-x-7 gap-y-2 border-b px-4.5 py-3 last:border-b-0 md:grid-cols-[minmax(150px,1fr)_minmax(140px,1.2fr)] xl:grid-cols-[minmax(170px,1.2fr)_auto_minmax(160px,1.6fr)]"
            >
              <div className="text-sm">
                <b className="inline-block min-w-10">{role.id}</b>
                <span lang="de" className="text-muted-foreground">
                  {role.name}
                </span>
              </div>
              <div
                className="flex flex-wrap gap-x-3 gap-y-1.5 md:col-span-full md:row-start-2 xl:col-span-1 xl:row-start-auto"
                aria-label={RESPONSIBILITY_LETTERS.map((letter) => `${letter} ${roleStats.letters[letter]}`).join(', ')}
              >
                {RESPONSIBILITY_LETTERS.map((letter) => (
                  <span
                    key={letter}
                    aria-hidden
                    className={cn('inline-flex min-w-10 items-center gap-1.25 text-[13px] tabular-nums', roleStats.letters[letter] === 0 && 'opacity-45')}
                  >
                    <ResponsibilityBadge letter={letter} />
                    {roleStats.letters[letter]}
                  </span>
                ))}
              </div>
              <div title={involvementLines(roleStats).join('\n')} className="md:row-start-1 md:col-start-2 xl:col-start-3">
                <RoleDistributionBar roleId={role.id} stats={roleStats} className="h-2" />
                <span className="sr-only" lang="de">
                  {involvementLines(roleStats).join('; ')}
                </span>
              </div>
            </li>
          )
        })}
      </ul>
      <div lang="de" aria-hidden className="flex flex-wrap gap-x-4 gap-y-1.5 border-t bg-muted/40 px-4.5 py-3 text-[12.5px] text-muted-foreground">
        {INVOLVEMENTS.map((involvement) => (
          <span key={involvement} className="inline-flex items-center gap-1.5">
            <i className={cn('inline-block h-2 w-3.5 rounded-full', involvement === 'none' ? 'ring-1 ring-border ring-inset' : INVOLVEMENT_BAR[involvement])} />
            {INVOLVEMENT_LABELS[involvement]}
          </span>
        ))}
      </div>
    </div>
  )
}
