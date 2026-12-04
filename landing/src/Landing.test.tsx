import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { LETTER_TEXTS } from '@/components/raci-styles'
import { computeRoleStats } from '@/features/raci/raci.roles'
import { LANG_STORAGE_KEY } from './i18n'
import { Landing } from './Landing'
import { PLAYGROUND_START, SAMPLE, SAMPLE_TASKS } from './sample'
import { displayUrl, site } from './site'

const [first, second] = PLAYGROUND_START
const fresh = PLAYGROUND_START[3]!
const PLAY = 'Ausschnitt der Verantwortungsmatrix'

/** Answers `min-width` queries for this width (phone: 390, tablet: 1000), like in App.test.tsx. */
function mockViewport(width: number) {
  const original = window.matchMedia
  window.matchMedia = (query: string) =>
    ({
      matches: /min-width:\s*(\d+)px/.test(query) ? width >= Number(/min-width:\s*(\d+)px/.exec(query)![1]) : false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }) as MediaQueryList
  return () => {
    window.matchMedia = original
  }
}

function setup() {
  const user = userEvent.setup()
  render(<Landing />)
  const play = () => screen.getByRole('table', { name: PLAY })
  /** A cell of the playground: the editor's cell, named „PL für „Aufgabe“: …“. */
  const cell = (task: typeof first, roleId: string) =>
    within(play()).getByRole('button', { name: new RegExp(`^${roleId} für „${task!.title}“:`) })
  /** Opens a cell's menu and picks an entry, as in the editor. */
  const choose = async (task: typeof first, roleId: string, option: RegExp) => {
    await user.click(cell(task, roleId))
    await user.click(await screen.findByRole('menuitemradio', { name: option }))
  }
  return { user, play, cell, choose }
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

  it('shows the five letters under the hero with the editor’s own texts', () => {
    setup()
    const band = screen.getByRole('list', { name: 'Die fünf Kürzel' })
    const items = within(band).getAllByRole('listitem')
    expect(items.map((item) => within(item).getByRole('heading').textContent)).toEqual([
      'Verantwortung',
      'Ausführung',
      'Entscheidung',
      'Beratung',
      'Information',
    ])
    LETTER_TEXTS.forEach(({ text }, index) => expect(items[index]).toHaveTextContent(text))
    // Shown once: no second set of letter cards further down.
    expect(screen.getAllByText(LETTER_TEXTS[0]!.text)).toHaveLength(1)
  })

  it('opens the editor’s cell menu and describes the change in the editor’s words', async () => {
    const { user, play, cell, choose } = setup()
    // PL has A in 1.1; „Verantwortet und führt aus“ makes it V/A, next to GF's V.
    expect(first!.assignments.PL).toBe('A')
    await user.click(cell(first, 'PL'))
    const menu = await screen.findByRole('menu')
    expect(within(menu).getByText('Zuordnung')).toBeInTheDocument()
    expect(within(menu).getByText('Kombinationen')).toBeInTheDocument()
    expect(within(menu).getByRole('menuitemcheckbox', { name: /Entscheidungsbefugnis/ })).toBeInTheDocument()
    await user.keyboard('{Escape}')

    await choose(first, 'PL', /Verantwortet und führt aus$/)
    expect(cell(first, 'PL')).toHaveAccessibleName(/: V\/A – Ergebnisverantwortung und Ausführung$/)
    expect(within(play()).getByText('Mehrere ergebnisverantwortliche Rollen (V): GF, PL')).toBeInTheDocument()
    expect(screen.getByText('Projektleitung verantwortet und führt jetzt aus (vorher: führt aus)')).toBeInTheDocument()
  })

  it('gives E from the menu to one role only', async () => {
    const { user, cell } = setup()
    // 1.2: GF decides.
    expect(second!.decisionAuthority).toBe('GF')
    await user.click(cell(second, 'MK'))
    const decide = await screen.findByRole('menuitemcheckbox', { name: /Entscheidungsbefugnis/ })
    expect(decide).toHaveTextContent('liegt bisher bei GF')
    await user.click(decide)
    expect(cell(second, 'MK')).toHaveAccessibleName(/, Entscheidungsbefugnis \(E\)$/)
    expect(cell(second, 'GF')).toHaveAccessibleName(/: V – Ergebnisverantwortung$/)
    expect(screen.getByText('Entscheidet jetzt: Marketing (vorher: Geschäftsführung)')).toBeInTheDocument()
  })

  it('takes the editor’s letter keys and arrow keys on a focused cell', async () => {
    const { user, play, cell } = setup()
    cell(fresh, 'MK').focus()
    await user.keyboard('v')
    await user.keyboard('{ArrowRight}a')
    expect(cell(fresh, 'MK')).toHaveAccessibleName(/: V – Ergebnisverantwortung$/)
    expect(cell(fresh, 'RED')).toHaveAccessibleName(/: A – Ausführung$/)
    expect(within(play()).getAllByText('Passt')).toHaveLength(4)

    // V and A in quick succession give V/A; E toggles the decision authority.
    cell(fresh, 'DEV').focus()
    await user.keyboard('va')
    expect(cell(fresh, 'DEV')).toHaveAccessibleName(/: V\/A – Ergebnisverantwortung und Ausführung$/)
    await user.keyboard('e')
    expect(screen.getByText('Entscheidet jetzt: Entwicklung (vorher: niemand)')).toBeInTheDocument()
    await user.keyboard('{Backspace}')
    expect(cell(fresh, 'DEV')).toHaveAccessibleName(/: Keine Zuordnung, Entscheidungsbefugnis \(E\)$/)
  })

  it('resets the playground to the sample', async () => {
    const { user, cell, choose } = setup()
    await choose(first, 'GF', /Information$/)
    expect(cell(first, 'GF')).toHaveAccessibleName(/: I – Information$/)
    await user.click(screen.getByRole('button', { name: 'Zurücksetzen' }))
    expect(cell(first, 'GF')).toHaveAccessibleName(/: V – Ergebnisverantwortung$/)
    expect(screen.getByText(/Noch nichts geändert/)).toBeInTheDocument()
  })

  it('counts the roles over the whole sample, with the playground’s new task once it has a letter', async () => {
    const { choose } = setup()
    const total = SAMPLE_TASKS.length
    expect(screen.getByText(new RegExp(`${SAMPLE.roles.length} Rollen · ${SAMPLE.sections.length} Themenbereiche · ${total} Aufgaben`))).toBeInTheDocument()
    const gf = computeRoleStats(SAMPLE_TASKS, SAMPLE.roles).GF!
    expect(screen.getByLabelText(`V ${gf.letters.V}, A ${gf.letters.A}, E ${gf.letters.E}, B ${gf.letters.B}, I ${gf.letters.I}`)).toBeInTheDocument()

    await choose(fresh, 'GF', /Ergebnisverantwortung$/)
    expect(screen.getByText(new RegExp(`${total + 1} Aufgaben .* mit Ihren Änderungen von oben`))).toBeInTheDocument()
    expect(screen.getByLabelText(`V ${gf.letters.V + 1}, A ${gf.letters.A}, E ${gf.letters.E}, B ${gf.letters.B}, I ${gf.letters.I}`)).toBeInTheDocument()
  })

  describe('on a phone', () => {
    let restore: () => void
    beforeEach(() => {
      restore = mockViewport(390)
    })
    afterEach(() => restore())

    it('shows one block per task with the same cell menu', async () => {
      const user = userEvent.setup()
      render(<Landing />)
      const play = screen.getByRole('group', { name: PLAY })
      expect(within(play).queryByRole('table')).not.toBeInTheDocument()
      expect(within(play).getAllByRole('listitem')).toHaveLength(PLAYGROUND_START.length)
      await user.click(within(play).getByRole('button', { name: /^MK für „Neue Aufgabe“:/ }))
      await user.click(await screen.findByRole('menuitemradio', { name: /Ausführung$/ }))
      expect(within(play).getByRole('button', { name: /^MK für „Neue Aufgabe“:/ })).toHaveAccessibleName(/: A – Ausführung$/)
    })
  })

  it('names the owner in the footer and links to the source code, the releases and more projects', () => {
    setup()
    const footer = screen.getByRole('contentinfo')
    expect(footer).toHaveTextContent(`Ein Projekt von ${site.name}, ${site.year}.`)
    expect(within(footer).getByRole('link', { name: site.name })).toHaveAttribute('href', site.portfolioUrl)
    const links: [string, string][] = [
      ['Quelltext', site.sourceUrl],
      ['Alle Versionen', site.releasesUrl],
      ['Weitere Projekte', site.portfolioUrl],
    ]
    for (const [label, url] of links) {
      // Each link shows its address as one reads it, without https://.
      expect(within(footer).getByRole('link', { name: `${label} ${displayUrl(url)}` })).toHaveAttribute('href', url)
    }
    expect(displayUrl('https://github.com/flndr/')).toBe('github.com/flndr')
  })

  it('links to the source code from the header', () => {
    setup()
    expect(within(screen.getByRole('banner')).getByRole('link', { name: 'Quelltext auf GitHub' })).toHaveAttribute('href', site.sourceUrl)
  })

  it('switches to English and remembers it; the editor’s texts stay German', async () => {
    window.history.replaceState(null, '', '/')
    localStorage.setItem(LANG_STORAGE_KEY, 'de')
    const { user } = setup()
    await user.click(screen.getByRole('radio', { name: 'English' }))
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Who does what?')
    expect(document.documentElement.lang).toBe('en')
    expect(screen.getByRole('contentinfo')).toHaveTextContent(`A project by ${site.name}, ${site.year}.`)
    expect(screen.getByRole('link', { name: 'Source code on GitHub' })).toBeInTheDocument()
    expect(localStorage.getItem(LANG_STORAGE_KEY)).toBe('en')
    const band = screen.getByRole('list', { name: 'The five letters' })
    expect(within(band).getByText(LETTER_TEXTS[0]!.text)).toHaveAttribute('lang', 'de')
    expect(within(band).getByText('Accountable for the result')).toBeInTheDocument()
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

  it('shows the dark screenshots in dark mode and the light ones in light mode', async () => {
    const { user } = setup()
    const sources = () => screen.getAllByRole('img').map((image) => image.getAttribute('src') ?? '')
    const screenshots = () => sources().filter((src) => /docs\/screenshots\//.test(src))
    // The test setup reports a dark system theme.
    expect(screenshots().length).toBeGreaterThan(0)
    expect(screenshots().filter((src) => !src.includes('-dunkel'))).toEqual([])
    await user.click(within(screen.getByRole('radiogroup', { name: 'Darstellung' })).getByRole('radio', { name: 'Hell' }))
    expect(screenshots().filter((src) => src.includes('-dunkel'))).toEqual([])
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
