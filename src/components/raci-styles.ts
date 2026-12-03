import { RACI_LABELS } from '@/features/raci/raci.types'
import type { RaciCellValue } from '@/features/raci/raci.types'
import { COMBINATIONS } from '@/features/raci/raci.letters'
import type { Involvement, ResponsibilityLetter, RoleStats } from '@/features/raci/raci.roles'

// Letters shown as separate badges in a cell (the cell value split up, plus E).
export { lettersOf } from '@/features/raci/raci.roles'
export type { ResponsibilityLetter } from '@/features/raci/raci.roles'
// The texts of the letters live in the domain layer (also used by the Confluence export).
export {
  ASSIGNMENT_RULES,
  COMBINATIONS,
  LETTER_TEXTS,
  LETTER_VERBS,
  combinationOf,
  letterMeaning,
} from '@/features/raci/raci.letters'
export type { Combination } from '@/features/raci/raci.letters'

/** B and I: a pale letter without a box, so the tinted V, A and E stand out. */
const SUBTLE = 'font-semibold text-slate-400/90 dark:text-slate-500'

/** V, A and E as tinted badges (colored letter, light background, thin ring); B and I pale. */
export const LETTER_STYLES: Record<ResponsibilityLetter, string> = {
  V: 'bg-rose-100 text-rose-700 ring-1 ring-inset ring-rose-300 dark:bg-rose-500/20 dark:text-rose-200 dark:ring-rose-400/40',
  A: 'bg-blue-100 text-blue-700 ring-1 ring-inset ring-blue-300 dark:bg-blue-500/20 dark:text-blue-200 dark:ring-blue-400/40',
  E: 'bg-emerald-100 text-emerald-800 ring-1 ring-inset ring-emerald-300 dark:bg-emerald-500/20 dark:text-emerald-200 dark:ring-emerald-400/40',
  B: SUBTLE,
  I: SUBTLE,
}

/** The letters as colored text without a box (stacked rows on phones and their legend). */
export const LETTER_TEXT_STYLES: Record<ResponsibilityLetter, string> = {
  V: 'text-rose-700 dark:text-rose-300',
  A: 'text-blue-700 dark:text-blue-300',
  E: 'text-emerald-700 dark:text-emerald-300',
  B: 'text-slate-400 dark:text-slate-500',
  I: 'text-slate-400/80 dark:text-slate-500',
}

/** Segments of a role's distribution bar: V and A tinted like their badges, B and I grey. */
export const INVOLVEMENT_BAR: Record<Involvement, string> = {
  V: 'bg-rose-400 dark:bg-rose-400/85',
  A: 'bg-blue-400 dark:bg-blue-400/85',
  E: 'bg-emerald-500 dark:bg-emerald-400/85',
  B: 'bg-slate-300 dark:bg-slate-500',
  I: 'bg-slate-200 dark:bg-slate-600/70',
  none: 'bg-transparent',
}

/**
 * Parts of the app icon (the "V"): V, A and E in their colors, B and I grey – B always the stronger
 * one. The favicon (src/assets/app-icon.svg) repeats these colors; a test keeps both in line.
 */
export const APP_ICON_FILLS: Record<ResponsibilityLetter, string> = {
  V: 'fill-rose-500 dark:fill-rose-400',
  A: 'fill-blue-500 dark:fill-blue-400',
  E: 'fill-emerald-500 dark:fill-emerald-400',
  B: 'fill-slate-500 dark:fill-slate-400',
  I: 'fill-slate-300 dark:fill-slate-600',
}

/**
 * Landing page, letters under the hero: a colored edge above each letter and a soft light from
 * its top-left corner (use with `bg-radial-[…] to-transparent`). V, A and E in their colors, B and
 * I grey – B stronger, as everywhere.
 */
export const LETTER_EDGE: Record<ResponsibilityLetter, string> = {
  V: 'bg-rose-500 dark:bg-rose-400',
  A: 'bg-blue-500 dark:bg-blue-400',
  E: 'bg-emerald-500 dark:bg-emerald-400',
  B: 'bg-slate-400 dark:bg-slate-500',
  I: 'bg-slate-200 dark:bg-slate-600',
}
/** Landing page, letters under the hero: B and I as a pale box with a very light ring (V, A and E keep their tinted badge). */
export const PALE_LETTER_BOX = 'bg-background/60 ring-1 ring-slate-300/60 ring-inset dark:bg-background/30 dark:ring-slate-400/25'
export const LETTER_GLOW: Record<ResponsibilityLetter, string> = {
  V: 'from-rose-400/25 dark:from-rose-400/20',
  A: 'from-blue-400/25 dark:from-blue-400/20',
  E: 'from-emerald-400/25 dark:from-emerald-400/20',
  B: 'from-slate-400/15 dark:from-slate-400/10',
  I: 'from-slate-300/15 dark:from-slate-400/[0.06]',
}

/** Base colors (RGB) of grid cells; the larger the share, the stronger the cell. */
export const LETTER_HEAT_RGB: Record<ResponsibilityLetter, string> = {
  V: '244 63 94',
  A: '59 130 246',
  E: '16 185 129',
  B: '148 163 184',
  I: '148 163 184',
}

/** Background of a grid cell: `count` of `total` tasks with the letter. */
export function heatStyle(letter: ResponsibilityLetter, count: number, total: number): { backgroundColor: string } | undefined {
  if (count === 0 || total === 0) return undefined
  return { backgroundColor: `rgb(${LETTER_HEAT_RGB[letter]} / ${0.1 + (count / total) * 0.6})` }
}

/** Meaning of a bar segment (each task counts once, by the role's strongest letter). */
export const INVOLVEMENT_LABELS: Record<Involvement, string> = {
  V: 'Verantwortet (V, auch mit A)',
  A: 'Führt aus (A ohne V)',
  E: 'Entscheidet (nur E)',
  B: 'Berät (B)',
  I: 'Wird informiert (I)',
  none: 'Nicht beteiligt',
}

/** The non-empty bar segments as lines, e.g. "Verantwortet (V, auch mit A): 34". */
export function involvementLines(stats: RoleStats): string[] {
  return (Object.keys(INVOLVEMENT_LABELS) as Involvement[])
    .filter((involvement) => stats.involvement[involvement] > 0)
    .map((involvement) => `${INVOLVEMENT_LABELS[involvement]}: ${stats.involvement[involvement]}`)
}

/** One entry of the cell menu: a value with or without E. */
export interface CellOption {
  key: string
  value: RaciCellValue
  decision: boolean
  label: string
}

/** Single values first, then the combinations; "no assignment" last. */
export const CELL_OPTIONS: { single: CellOption[]; combinations: CellOption[]; none: CellOption } = {
  single: (['V', 'A', 'B', 'I'] as const).map((value) => ({ key: value, value, decision: false, label: RACI_LABELS[value] })),
  combinations: [
    { key: 'V/A', value: 'V/A', decision: false, label: COMBINATIONS[0]!.title },
    { key: 'V+E', value: 'V', decision: true, label: COMBINATIONS[1]!.title },
    { key: 'A+E', value: 'A', decision: true, label: COMBINATIONS[2]!.title },
    { key: 'V/A+E', value: 'V/A', decision: true, label: COMBINATIONS[3]!.title },
  ],
  // Listed under "Zuordnung" right after I, so the short label suffices (screen readers keep "Keine Zuordnung").
  none: { key: 'none', value: '', decision: false, label: 'Keine' },
}

/**
 * Menu entry matching a cell: V, A and V/A with E are combinations; B, I or nothing with E show
 * the plain value (E is then shown by the separate checkbox).
 */
export function cellOptionKey(value: RaciCellValue, decision: boolean): string {
  const withE = decision && (value === 'V' || value === 'A' || value === 'V/A')
  return `${value || 'none'}${withE ? '+E' : ''}`
}

/**
 * Segmented control (views, modes, letter tabs): a grey track, the chosen item as a raised tile.
 * Use with `<ToggleGroup spacing={0}>`; the "!" overrides the group's joined-button defaults.
 */
export const SEGMENTED = 'rounded-lg bg-muted p-0.5 ring-1 ring-border/60 ring-inset'
export const SEGMENTED_ITEM =
  'gap-1.5 !rounded-md !px-3 text-muted-foreground hover:bg-transparent hover:text-foreground data-[state=on]:bg-card data-[state=on]:text-foreground data-[state=on]:shadow-sm dark:data-[state=on]:bg-background'

/** Filter buttons above the table: plain text until a filter is set, then tinted blue. */
export const FILTER_TRIGGER = 'max-w-64 gap-1 px-2 font-normal text-muted-foreground hover:text-foreground'
export const FILTER_TRIGGER_ACTIVE =
  'bg-blue-50 font-medium text-blue-700 hover:bg-blue-100 hover:text-blue-700 aria-expanded:bg-blue-100 aria-expanded:text-blue-700 dark:bg-blue-500/15 dark:text-blue-300 dark:hover:bg-blue-500/20 dark:hover:text-blue-300'

/** Amber hint boxes (accountability warnings, draft status). */
export const WARNING_STYLE =
  'bg-amber-50 text-amber-800 ring-1 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/30'

/** Task number ("1.2") in the table, on the role page and in the details. */
export const TASK_NUMBER = 'font-mono text-xs whitespace-nowrap text-muted-foreground tabular-nums'

/** Status as a small pill (task rows, details header); the dot inside takes `statusStyle().dot`. */
export const STATUS_CHIP =
  'inline-flex max-w-full items-center gap-1.5 rounded-full bg-foreground/[0.06] px-2 py-px text-[11px] font-medium text-foreground/80'

/** Colors for task statuses (dot in the status chip, stripe at the row's left edge). */
const STATUS_PALETTE = [
  { dot: 'bg-slate-400', stripe: 'shadow-[inset_4px_0_0_var(--color-slate-400)]' },
  { dot: 'bg-amber-400', stripe: 'shadow-[inset_4px_0_0_var(--color-amber-400)]' },
  { dot: 'bg-emerald-500', stripe: 'shadow-[inset_4px_0_0_var(--color-emerald-500)]' },
  { dot: 'bg-sky-500', stripe: 'shadow-[inset_4px_0_0_var(--color-sky-500)]' },
  { dot: 'bg-fuchsia-500', stripe: 'shadow-[inset_4px_0_0_var(--color-fuchsia-500)]' },
  { dot: 'bg-teal-500', stripe: 'shadow-[inset_4px_0_0_var(--color-teal-500)]' },
  { dot: 'bg-orange-500', stripe: 'shadow-[inset_4px_0_0_var(--color-orange-500)]' },
  { dot: 'bg-lime-500', stripe: 'shadow-[inset_4px_0_0_var(--color-lime-500)]' },
  { dot: 'bg-pink-500', stripe: 'shadow-[inset_4px_0_0_var(--color-pink-500)]' },
  { dot: 'bg-indigo-500', stripe: 'shadow-[inset_4px_0_0_var(--color-indigo-500)]' },
] as const

/** Well-known statuses keep their meaning-bearing color regardless of their position in the list. */
const KNOWN_STATUS_COLORS: Record<string, number> = {
  entwurf: 0, // grey
  'in diskussion': 1, // amber
  beschlossen: 2, // green
  abgestimmt: 3, // sky blue
}

/** Statuses that are not in the list (e.g. from an imported file) stay neutral. */
const UNLISTED_STATUS = { dot: 'bg-slate-300 dark:bg-slate-600', stripe: '' }

/**
 * Color of a status: fixed for the well-known statuses (Entwurf, In Diskussion, Beschlossen,
 * Abgestimmt); other statuses take the next unused palette colors in list order.
 */
export function statusStyle(statuses: readonly string[], status: string): { dot: string; stripe: string } {
  if (!statuses.includes(status)) return UNLISTED_STATUS
  const known = (name: string) => KNOWN_STATUS_COLORS[name.trim().toLocaleLowerCase('de')]
  const own = known(status)
  if (own !== undefined) return STATUS_PALETTE[own]!
  const used = new Set(statuses.map(known).filter((index) => index !== undefined))
  const free = STATUS_PALETTE.map((_, index) => index).filter((index) => !used.has(index))
  const position = statuses.filter((name) => known(name) === undefined).indexOf(status)
  return STATUS_PALETTE[free[position % free.length]!]!
}
