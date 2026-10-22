import { INVOLVEMENTS } from '@/features/raci/raci.roles'
import type { RoleStats } from '@/features/raci/raci.roles'
import { cn } from '@/lib/utils'
import { INVOLVEMENT_BAR } from './raci-styles'

/**
 * Thin bar: how a role takes part in the tasks – each task once, by the role's strongest letter
 * (V pink, only A blue, B and I grey). Decorative; the numbers are given as text next to it.
 */
export function RoleDistributionBar({ roleId, stats, className }: { roleId: string; stats: RoleStats; className?: string }) {
  return (
    <span
      aria-hidden
      data-role-bar={roleId}
      className={cn('flex h-1.5 w-full overflow-hidden rounded-full bg-foreground/[0.07]', className)}
    >
      {stats.total > 0 &&
        INVOLVEMENTS.map((involvement) =>
          involvement !== 'none' && stats.involvement[involvement] > 0 ? (
            <span
              key={involvement}
              data-involvement={involvement}
              className={INVOLVEMENT_BAR[involvement]}
              style={{ width: `${(stats.involvement[involvement] / stats.total) * 100}%` }}
            />
          ) : null,
        )}
    </span>
  )
}
