import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { computeRoleStats } from '@/features/raci/raci.roles'
import { taskNumber } from '@/features/raci/raci.numbering'
import { LANG_STORAGE_KEY } from './i18n'
import { Landing } from './Landing'
import { PLAYGROUND_START, SAMPLE, SAMPLE_TASKS } from './sample'

const [first] = PLAYGROUND_START
const fresh = PLAYGROUND_START[3]!
const role = (id: string) => SAMPLE.roles.find((candidate) => candidate.id === id)!

function setup() {
  const user = userEvent.setup()
  render(<Landing />)
  const play = () => screen.getByRole('group', { name: 'Ausschnitt der Verantwortungsmatrix' })
  /** A cell of the playground, by task and role (its name ends with the current letters). */
  const cell = (task: typeof first, roleId: string) =>
    within(play()).getByRole('button', {
      name: new RegExp(`^${taskNumber(task!.id).replace('.', '\\.')} .* – ${role(roleId).name} \\(${roleId}\\):`),
    })
  return { user, play, cell }
}

// jsdom's browser language is English; the page starts in German here unless a test says otherwise.
beforeEach(() => {
  window.history.replaceState(null, '', '/?lang=de')
})
afterEach(() => {
  window.history.replaceState(null, '', '/')
})

describe('Landing page', () => {
  it('shows the sample slice with the editor’s rule check', () => {
    const { play } = setup()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Wer macht was?')
    // Three complete tasks and the new one, which has neither V nor A yet.
    expect(within(play()).getAllByText('Passt')).toHaveLength(3)
    expect(within(play()).getByText('Keine ergebnisverantwortliche Rolle (V) zugeordnet')).toBeInTheDocument()
    expect(within(play()).getByText('Keine ausführende Rolle (A) zugeordnet')).toBeInTheDocument()
    expect(screen.getByText(/Noch nichts geändert/)).toBeInTheDocument()
  })

  it('sets letters by click and describes the change in the editor’s words', async () => {
    const { user, play, cell } = setup()
    // PL has A in 1.1; adding V makes it V/A and a second V next to GF.
    expect(first!.assignments.PL).toBe('A')
    await user.click(cell(first, 'PL'))
    expect(cell(first, 'PL')).toHaveAccessibleName(/\(PL\): V A$/)
    expect(within(play()).getByText('Mehrere ergebnisverantwortliche Rollen (V): GF, PL')).toBeInTheDocument()
    expect(screen.getByText('Projektleitung verantwortet und führt jetzt aus (vorher: führt aus)')).toBeInTheDocument()
  })

  it('takes the letters as keys on a focused cell and gives E to one role only', async () => {
    const { user, play, cell } = setup()
    cell(fresh, 'MK').focus()
    await user.keyboard('v')
    await user.keyboard('{ArrowRight}a')
    expect(cell(fresh, 'MK')).toHaveAccessibleName(/\(MK\): V$/)
    expect(cell(fresh, 'RED')).toHaveAccessibleName(/\(RED\): A$/)
    expect(within(play()).getAllByText('Passt')).toHaveLength(4)

    await user.keyboard('e')
    cell(fresh, 'MK').focus()
    await user.keyboard('e')
    expect(cell(fresh, 'MK')).toHaveAccessibleName(/\(MK\): V E$/)
    expect(cell(fresh, 'RED')).toHaveAccessibleName(/\(RED\): A$/)
    expect(screen.getByText('Entscheidet jetzt: Marketing (vorher: niemand)')).toBeInTheDocument()

    await user.keyboard('{Backspace}')
    expect(cell(fresh, 'MK')).toHaveAccessibleName(/\(MK\): leer$/)
  })

  it('resets the playground to the sample', async () => {
    const { user, cell } = setup()
    await user.click(screen.getByRole('radio', { name: 'I – Information' }))
    await user.click(cell(first, 'GF'))
    expect(cell(first, 'GF')).toHaveAccessibleName(/\(GF\): I$/)
    await user.click(screen.getByRole('button', { name: 'Zurücksetzen' }))
    expect(cell(first, 'GF')).toHaveAccessibleName(/\(GF\): V$/)
    expect(screen.getByText(/Noch nichts geändert/)).toBeInTheDocument()
  })

  it('counts the roles over the whole sample, with the playground’s new task once it has a letter', async () => {
    const { user, cell } = setup()
    const total = SAMPLE_TASKS.length
    expect(screen.getByText(new RegExp(`${SAMPLE.roles.length} Rollen · ${SAMPLE.sections.length} Themenbereiche · ${total} Aufgaben`))).toBeInTheDocument()
    const gf = computeRoleStats(SAMPLE_TASKS, SAMPLE.roles).GF!
    expect(screen.getByLabelText(`V ${gf.letters.V}, A ${gf.letters.A}, E ${gf.letters.E}, B ${gf.letters.B}, I ${gf.letters.I}`)).toBeInTheDocument()

    await user.click(cell(fresh, 'GF'))
    expect(screen.getByText(new RegExp(`${total + 1} Aufgaben .* mit Ihren Änderungen von oben`))).toBeInTheDocument()
    expect(screen.getByLabelText(`V ${gf.letters.V + 1}, A ${gf.letters.A}, E ${gf.letters.E}, B ${gf.letters.B}, I ${gf.letters.I}`)).toBeInTheDocument()
  })

  it('switches to English and remembers it; the editor’s texts stay German', async () => {
    window.history.replaceState(null, '', '/')
    localStorage.setItem(LANG_STORAGE_KEY, 'de')
    const { user } = setup()
    await user.click(screen.getByRole('radio', { name: 'English' }))
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Who does what?')
    expect(document.documentElement.lang).toBe('en')
    expect(localStorage.getItem(LANG_STORAGE_KEY)).toBe('en')
    expect(screen.getByText('Ergebnisverantwortung')).toBeInTheDocument()
    expect(screen.getByText('Accountable for the result')).toBeInTheDocument()
  })

  it('takes the language from the address', () => {
    window.history.replaceState(null, '', '/?lang=en')
    render(<Landing />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Who does what?')
  })

  it('shares the theme choice with the editor', async () => {
    const { user } = setup()
    // The test setup reports a dark system theme; choosing light is remembered like in the app.
    await user.click(within(screen.getByRole('radiogroup', { name: 'Darstellung' })).getByRole('radio', { name: 'Hell' }))
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(localStorage.getItem('raci-editor/ui/theme')).toBe('light')
  })

  it('swaps only the screenshot with the band’s own switch', async () => {
    const { user } = setup()
    const band = screen.getByRole('radiogroup', { name: 'Bildschirmfoto' })
    // Starts like the page (dark in the test setup).
    expect(screen.getByRole('img', { name: 'VAEBI-Editor im dunklen Modus' })).toBeInTheDocument()
    await user.click(within(band).getByRole('radio', { name: /Hell/ }))
    expect(screen.getByRole('img', { name: 'VAEBI-Editor im hellen Modus' })).toBeInTheDocument()
    expect(document.documentElement.dataset.theme).toBeUndefined()
  })
})
