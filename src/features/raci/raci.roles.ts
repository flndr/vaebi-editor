import type { RaciRole, RaciSection, RaciTask } from './raci.types'

/**
 * Letters a role holds in a task: the cell value split up, plus E for the decision authority –
 * V Ergebnisverantwortung, A Ausführung, E Entscheidungsbefugnis, B Beratung, I Information.
 */
export type ResponsibilityLetter = 'V' | 'A' | 'E' | 'B' | 'I'

/** From strongest to weakest. */
export const RESPONSIBILITY_LETTERS: readonly ResponsibilityLetter[] = ['V', 'A', 'E', 'B', 'I']

/** "V/A" with decision authority → V, A, E. */
export function lettersOf(value: string, decision: boolean): ResponsibilityLetter[] {
  const letters = value ? (value.split('/') as ResponsibilityLetter[]) : []
  return decision ? [...letters, 'E'] : letters
}

/** The letters of one role in one task. */
export function roleLetters(task: RaciTask, roleId: string): ResponsibilityLetter[] {
  return lettersOf(task.assignments[roleId] ?? '', task.decisionAuthority === roleId)
}

/** How a role takes part in a task, by its strongest letter – each task counts once. */
export type Involvement = ResponsibilityLetter | 'none'

export const INVOLVEMENTS: readonly Involvement[] = [...RESPONSIBILITY_LETTERS, 'none']

export interface RoleStats {
  /** Tasks per letter; V/A counts for V and for A. */
  letters: Record<ResponsibilityLetter, number>
  /** Each task once, by the strongest letter (V before A, E, B, I). */
  involvement: Record<Involvement, number>
  /** Tasks with V or A – what the role works on. */
  working: number
  /** Number of tasks counted. */
  total: number
}

/** Statistics of every role over the given tasks, keyed by role ID. */
export function computeRoleStats(tasks: readonly RaciTask[], roles: readonly RaciRole[]): Record<string, RoleStats> {
  const result: Record<string, RoleStats> = {}
  for (const role of roles) {
    const stats: RoleStats = {
      letters: { V: 0, A: 0, E: 0, B: 0, I: 0 },
      involvement: { V: 0, A: 0, E: 0, B: 0, I: 0, none: 0 },
      working: 0,
      total: tasks.length,
    }
    for (const task of tasks) {
      const letters = roleLetters(task, role.id)
      for (const letter of letters) stats.letters[letter] += 1
      stats.involvement[RESPONSIBILITY_LETTERS.find((letter) => letters.includes(letter)) ?? 'none'] += 1
    }
    stats.working = stats.involvement.V + stats.involvement.A
    result[role.id] = stats
  }
  return result
}

export interface RoleTaskEntry {
  section: RaciSection
  task: RaciTask
  /** All letters of the role in this task (e.g. V, A, E). */
  letters: ResponsibilityLetter[]
}

/** The tasks of a role per letter, in document order; a V/A task is listed under V and under A. */
export function roleTasksByLetter(
  sections: readonly RaciSection[],
  roleId: string,
): Record<ResponsibilityLetter, RoleTaskEntry[]> {
  const result: Record<ResponsibilityLetter, RoleTaskEntry[]> = { V: [], A: [], E: [], B: [], I: [] }
  for (const section of sections) {
    for (const task of section.tasks) {
      const letters = roleLetters(task, roleId)
      for (const letter of letters) result[letter].push({ section, task, letters })
    }
  }
  return result
}

export interface SectionLetterCounts {
  section: RaciSection
  /** Tasks per role ID that have the letter. */
  counts: Record<string, number>
}

/** Per Themenbereich: in how many of its tasks each role has the letter. */
export function sectionLetterCounts(
  sections: readonly RaciSection[],
  roles: readonly RaciRole[],
  letter: ResponsibilityLetter,
): SectionLetterCounts[] {
  return sections.map((section) => ({
    section,
    counts: Object.fromEntries(
      roles.map((role) => [role.id, section.tasks.filter((task) => roleLetters(task, role.id).includes(letter)).length]),
    ),
  }))
}

export interface RoleSectionCounts {
  section: RaciSection
  /** Tasks of the Themenbereich per letter of the role (V/A counts for V and for A). */
  letters: Record<ResponsibilityLetter, number>
}

/** Per Themenbereich: in how many of its tasks the role has each letter. */
export function roleSectionCounts(sections: readonly RaciSection[], roleId: string): RoleSectionCounts[] {
  return sections.map((section) => {
    const letters: Record<ResponsibilityLetter, number> = { V: 0, A: 0, E: 0, B: 0, I: 0 }
    for (const task of section.tasks) {
      for (const letter of roleLetters(task, roleId)) letters[letter] += 1
    }
    return { section, letters }
  })
}

/** IDs of the roles that hold the letter in the task, in role order. */
export function holdersOf(task: RaciTask, roles: readonly RaciRole[], letter: ResponsibilityLetter): string[] {
  return roles.filter((role) => roleLetters(task, role.id).includes(letter)).map((role) => role.id)
}
