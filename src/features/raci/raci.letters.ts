import type { ResponsibilityLetter } from './raci.roles'
import { RACI_LABELS } from './raci.types'

// Texts for the letters V, A, E, B, I – given by the business side and used verbatim (legend,
// cell menu and tooltip, role views, Confluence export).

/** Name of a letter, e.g. "V" → "Ergebnisverantwortung". */
export function letterMeaning(letter: ResponsibilityLetter): string {
  return letter === 'E' ? 'Entscheidungsbefugnis' : RACI_LABELS[letter]
}

/** The legend: each letter with its name and what a role with it does. */
export const LETTER_TEXTS: { letter: ResponsibilityLetter; label: string; text: string }[] = [
  {
    letter: 'V',
    label: 'Ergebnisverantwortung',
    text: 'Verantwortet, dass das vereinbarte Arbeitsergebnis vollständig und in der erforderlichen Qualität vorliegt.',
  },
  { letter: 'A', label: 'Ausführung', text: 'Bearbeitet die Aufgabe und erstellt das Arbeitsergebnis.' },
  {
    letter: 'E',
    label: 'Entscheidungsbefugnis',
    text: 'Trifft eine ausdrücklich benannte verbindliche Entscheidung oder Freigabe.',
  },
  { letter: 'B', label: 'Beratung', text: 'Wird mit fachlichen Einschätzungen einbezogen.' },
  { letter: 'I', label: 'Information', text: 'Wird über relevante Entscheidungen und Ergebnisse informiert.' },
]

/** The rules for assigning the letters (legend, Confluence export). */
export const ASSIGNMENT_RULES =
  'Je Aufgabe genau eine Rolle mit V und mindestens eine Rolle mit A. Beide können zusammenfallen. E wird für konkret benannte Entscheidungen oder Freigaben vergeben; B und I nach Bedarf.'

/** Short verb per letter, e.g. for counts: "34 Verantwortet". */
export const LETTER_VERBS: Record<ResponsibilityLetter, string> = {
  V: 'Verantwortet',
  A: 'Führt aus',
  E: 'Entscheidet',
  B: 'Berät',
  I: 'Informiert',
}

export interface Combination {
  letters: ResponsibilityLetter[]
  /** Short form for the cell menu. */
  title: string
  /** Full meaning (legend, cell tooltip). */
  text: string
}

/** What a role holding several of V, A and E at once means. */
export const COMBINATIONS: Combination[] = [
  { letters: ['V', 'A'], title: 'Verantwortet und führt aus', text: 'Verantwortet das Ergebnis und führt die Aufgabe selbst aus.' },
  { letters: ['V', 'E'], title: 'Verantwortet und entscheidet', text: 'Verantwortet das Ergebnis und trifft die benannte Entscheidung.' },
  { letters: ['A', 'E'], title: 'Führt aus und entscheidet', text: 'Führt die Aufgabe aus und trifft die benannte Entscheidung.' },
  {
    letters: ['V', 'A', 'E'],
    title: 'Verantwortet, führt aus und entscheidet',
    text: 'Verantwortet das Ergebnis, führt die Aufgabe aus und trifft die benannte Entscheidung.',
  },
]

/** The combination of V, A and E in a cell (B and I do not matter), if it is one of the four. */
export function combinationOf(letters: readonly ResponsibilityLetter[]): Combination | undefined {
  const key = (['V', 'A', 'E'] as const).filter((letter) => letters.includes(letter)).join('')
  return COMBINATIONS.find((combination) => combination.letters.join('') === key)
}
