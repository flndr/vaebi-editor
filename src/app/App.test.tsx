import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { STORAGE_KEY } from '@/features/raci/raci.storage'
import { ANCHOR_TASK, SAMPLE, SAMPLE_TEXT, SAMPLE_V1_TEXT } from '@/test/fixtures'
import { App } from './App'

// The sample "Website-Relaunch Musterfirma": roles GF, PL, MK, RED, UX, DEV, DSB; 6 Themenbereiche.
// Anchor task RACI-01-001: GF = V, PL = A (the only A), MK = B, RED = I, UX = I, DEV = I, DSB = B; no E.
const TASK = ANCHOR_TASK
const TASKS = SAMPLE.sections.flatMap((section) => section.tasks)
const TOTAL = TASKS.length
const SECTIONS = SAMPLE.sections.length
const PLANNING = /^Planung und Steuerung/ // S01
const anchorCell = (role: string) => new RegExp(`^${role} für „${TASK}“`)

/** Renders the app with the sample (or `text`, unless `empty`); keeps already stored data. */
function setup({ empty = false, text = SAMPLE_TEXT } = {}) {
  if (!empty && localStorage.getItem(STORAGE_KEY) === null) localStorage.setItem(STORAGE_KEY, text)
  const user = userEvent.setup()
  const utils = render(<App />)
  return { user, ...utils }
}

const navigation = () => within(screen.getByRole('navigation', { name: 'Themenbereiche' }))
const rows = () => document.querySelectorAll('tbody tr[data-task-id]')
const row = (taskId: string) => {
  const element = document.querySelector<HTMLElement>(`tr[data-task-id="${taskId}"]`)
  if (!element) throw new Error(`row ${taskId} not found`)
  return within(element)
}
const storedDocument = () => JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')

/** Sets the status of a task from its row menu (the status submenu opens with the keyboard in jsdom). */
async function setStatusFromMenu(user: ReturnType<typeof userEvent.setup>, taskId: string, title: string, status: string) {
  await user.click(row(taskId).getByRole('button', { name: `Aktionen für „${title}“` }))
  ;(await screen.findByRole('menuitem', { name: 'Status' })).focus()
  await user.keyboard('{ArrowRight}')
  await user.click(await screen.findByRole('menuitemradio', { name: status }))
}

async function chooseCell(user: ReturnType<typeof userEvent.setup>, name: RegExp, option: RegExp) {
  await user.click(screen.getByRole('button', { name }))
  await user.click(await screen.findByRole('menuitemradio', { name: option }))
}

describe('App', { timeout: 30_000 }, () => {
  it('shows all sections, tasks and role columns of the sample', () => {
    setup()
    const nav = navigation()
    expect(nav.getAllByRole('button', { name: /^Aktionen für Themenbereich/ })).toHaveLength(SECTIONS)
    expect(nav.getByRole('button', { name: /^Alle Aufgaben/ })).toHaveTextContent(String(TOTAL))
    expect(nav.getByRole('button', { name: /^Launch und Betrieb/ })).toHaveTextContent(String(SAMPLE.sections[5]!.tasks.length))
    expect(rows()).toHaveLength(TOTAL)
    const roles = [
      ['GF', 'Geschäftsführung'],
      ['PL', 'Projektleitung'],
      ['MK', 'Marketing'],
      ['RED', 'Redaktion'],
      ['UX', 'Design'],
      ['DEV', 'Entwicklung'],
      ['DSB', 'Datenschutz'],
    ]
    for (const [id, name] of roles) {
      expect(screen.getByRole('columnheader', { name: `${name} (${id})` })).toBeInTheDocument()
    }
    expect(screen.getByText('Alle Änderungen lokal gespeichert')).toBeInTheDocument()
  })

  it('filters by section and search text', async () => {
    const { user } = setup()
    await user.click(navigation().getByRole('button', { name: /^Recht und Datenschutz/ }))
    expect(screen.getByRole('heading', { level: 2, name: 'Recht und Datenschutz' })).toBeInTheDocument()
    expect(rows()).toHaveLength(SAMPLE.sections[4]!.tasks.length)

    // "Barrierefreiheit" is in the titles of 2.5 and 5.4.
    await user.type(screen.getByRole('searchbox', { name: 'Aufgaben durchsuchen' }), 'BARRIEREFREIHEIT')
    await waitFor(() => expect(rows()).toHaveLength(1))
    expect(rows()[0]).toHaveAttribute('data-task-id', 'RACI-05-004')

    await user.click(navigation().getByRole('button', { name: PLANNING }))
    expect(rows()).toHaveLength(0)
    expect(screen.getByText('Keine Aufgaben entsprechen der Suche oder dem Filter.')).toBeInTheDocument()

    await user.click(navigation().getByRole('button', { name: /^Alle Aufgaben/ }))
    expect(rows()).toHaveLength(2)
    expect([...rows()].every((r) => /barrierefreiheit/i.test(r.textContent ?? ''))).toBe(true)
    await user.click(screen.getByRole('button', { name: 'Suche löschen' }))
    await waitFor(() => expect(rows()).toHaveLength(TOTAL))
  })

  /** ID the next task of a Themenbereich receives: the next number after the highest one. */
  const nextTaskId = (sectionIndex: number) => {
    const section = SAMPLE.sections[sectionIndex]!
    const highest = Math.max(0, ...section.tasks.map((task) => Number(task.id.slice(-3))))
    return `${section.tasks[0]!.id.slice(0, -3)}${String(highest + 1).padStart(3, '0')}`
  }
  const newTitleField = (taskId: string) =>
    row(taskId).getByRole('textbox', { name: 'Bezeichnung von „Neue Aufgabe“' }) as HTMLTextAreaElement

  it('adds a row to the opened section at once, with its title ready to be typed over', async () => {
    const { user } = setup()
    const index = SAMPLE.sections.findIndex((section) => section.title === 'Inhalte')
    const id = nextTaskId(index)
    await user.click(navigation().getByRole('button', { name: /^Inhalte/ }))
    await user.click(screen.getAllByRole('button', { name: 'Zeile hinzufügen' })[0]!) // header button

    expect(screen.queryByRole('dialog')).toBeNull()
    expect(rows()).toHaveLength(SAMPLE.sections[index]!.tasks.length + 1)
    const field = newTitleField(id)
    expect(field).toHaveFocus()
    expect([field.selectionStart, field.selectionEnd]).toEqual([0, 'Neue Aufgabe'.length])
    const stored = storedDocument().sections[index].tasks.at(-1)
    expect(stored).toMatchObject({ id, title: 'Neue Aufgabe', status: SAMPLE.workflow!.defaultTaskStatus })
    expect(Object.values(stored.assignments)).toEqual(SAMPLE.roles.map(() => ''))
    // The new task is highlighted, its details do not open by themselves.
    expect(document.querySelector(`tr[data-task-id="${id}"] > th`)).toHaveClass('animate-row-flash')
    expect(screen.queryByRole('complementary', { name: 'Aufgabendetails' })).toBeNull()

    // Typing replaces the selected title; Enter saves and returns to the table.
    await user.keyboard('Inhalte freigeben{Enter}')
    expect(storedDocument().sections[index].tasks.at(-1).title).toBe('Inhalte freigeben')
    expect(row(id).getByRole('textbox', { name: 'Bezeichnung von „Inhalte freigeben“' })).toHaveValue('Inhalte freigeben')
    expect(document.querySelector(`tr[data-task-id="${id}"] > th`)).toHaveFocus()
  })

  it('adds a row in „Alle Aufgaben“ to the last Themenbereich and clears a search that would hide it', async () => {
    const { user } = setup()
    const last = SAMPLE.sections.length - 1
    const id = nextTaskId(last)
    const search = screen.getByRole('searchbox', { name: 'Aufgaben durchsuchen' })
    await user.type(search, 'Barrierefreiheit')
    await user.click(screen.getAllByRole('button', { name: 'Zeile hinzufügen' })[0]!)

    expect(search).toHaveValue('')
    expect(rows()).toHaveLength(TOTAL + 1)
    expect(storedDocument().sections[last].tasks.at(-1)).toMatchObject({ id, title: 'Neue Aufgabe' })
    // Escape keeps the title it was created with.
    expect(newTitleField(id)).toHaveFocus()
    await user.keyboard('Abc{Escape}')
    expect(newTitleField(id)).toHaveValue('Neue Aufgabe')
    expect(storedDocument().sections[last].tasks.at(-1).title).toBe('Neue Aufgabe')
  })

  it('switches to the task table when a row is added from another view', async () => {
    const { user } = setup()
    await user.click(screen.getByRole('radio', { name: 'Rollen' }))
    await user.click(screen.getAllByRole('button', { name: 'Zeile hinzufügen' })[0]!)
    expect(screen.getByRole('radio', { name: 'Aufgaben' })).toBeChecked()
    expect(newTitleField(nextTaskId(SAMPLE.sections.length - 1))).toHaveFocus()
  })

  it('opens the details only with the button ▣, not with a click into the row', async () => {
    const { user } = setup()
    const details = () => screen.queryByRole('complementary', { name: 'Aufgabendetails' })
    await user.click(document.querySelector<HTMLElement>('tr[data-task-id="RACI-01-001"] > th')!)
    await user.click(row('RACI-01-001').getByText('1.1'))
    expect(details()).toBeNull()

    // Duplicating from the row menu keeps the details closed.
    await user.click(row('RACI-01-001').getByRole('button', { name: `Aktionen für „${TASK}“` }))
    await user.click(await screen.findByRole('menuitem', { name: 'Duplizieren' }))
    expect(storedDocument().sections[0].tasks[1].id).toBe('RACI-01-007')
    expect(details()).toBeNull()

    await user.click(row('RACI-01-001').getByRole('button', { name: `Details zu „${TASK}“` }))
    expect(details()).toBeInTheDocument()
  })

  it('edits title and outcome in place: Enter saves, Escape discards, empty title is rejected', async () => {
    const { user } = setup()
    const title = () => row('RACI-01-001').getByRole('textbox', { name: /^Bezeichnung von/ })
    await user.click(title())
    await user.clear(title())
    await user.keyboard('{Enter}')
    expect(title()).toHaveValue(TASK)

    await user.click(title())
    await user.keyboard('{End} verworfen{Escape}')
    expect(title()).toHaveValue(TASK)

    await user.click(title())
    await user.clear(title())
    await user.keyboard('Strategie neu{Enter}')
    expect(title()).not.toHaveFocus()
    expect(storedDocument().sections[0].tasks[0].title).toBe('Strategie neu')
    // Editing in place does not open the details panel.
    expect(screen.queryByRole('complementary', { name: 'Aufgabendetails' })).toBeNull()

    const outcome = row('RACI-01-001').getByRole('textbox', { name: /^Ergebnis von/ })
    await user.click(outcome)
    await user.keyboard('Ziele liegen vor{Shift>}{Enter}{/Shift}abgestimmt mit GF')
    await user.click(document.body)
    expect(storedDocument().sections[0].tasks[0].outcome).toBe('Ziele liegen vor\nabgestimmt mit GF')

    await user.click(row('RACI-01-001').getByRole('button', { name: 'Details zu „Strategie neu“' }))
    const panel = within(screen.getByRole('complementary', { name: 'Aufgabendetails' }))
    expect(panel.getByLabelText('Ergebnis')).toHaveValue('Ziele liegen vor\nabgestimmt mit GF')
  })

  it('renames a task from the row menu', async () => {
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: `Aktionen für „${TASK}“` }))
    await user.click(await screen.findByRole('menuitem', { name: 'Umbenennen' }))
    const title = row('RACI-01-001').getByRole('textbox', { name: /^Bezeichnung von/ })
    await waitFor(() => expect(title).toHaveFocus())
    await user.keyboard('Über das Menü umbenannt{Enter}')
    expect(storedDocument().sections[0].tasks[0].title).toBe('Über das Menü umbenannt')
  })

  it('changes and clears cells and keeps them after a reload', async () => {
    const { user, unmount } = setup()
    await chooseCell(user, anchorCell('MK'), /^I\s*Information$/)
    await chooseCell(user, anchorCell('DSB'), /^Keine$/)
    expect(storedDocument().sections[0].tasks[0].assignments).toMatchObject({ MK: 'I', DSB: '' })

    unmount()
    render(<App />)
    expect(screen.getByRole('button', { name: anchorCell('MK') })).toHaveTextContent('I')
    const cleared = screen.getByRole('button', { name: anchorCell('DSB') })
    expect(cleared).toHaveAccessibleName(/: Keine Zuordnung$/)
    expect(cleared.textContent).toBe('') // empty cells stay blank
  })

  it('sets the hovered cell from the keyboard', async () => {
    const { user } = setup()
    const cell = () => screen.getByRole('button', { name: anchorCell('MK') })
    const stored = () => storedDocument()?.sections[0].tasks[0].assignments.MK

    await user.hover(cell())
    await user.keyboard('i')
    expect(cell()).toHaveAccessibleName(/: I – Information$/)
    expect(stored()).toBe('I')

    await user.keyboard('va')
    expect(stored()).toBe('V/A')
    expect(cell()).toHaveTextContent('VA')
    await user.keyboard('-')
    expect(stored()).toBe('')
    await user.keyboard('B')
    expect(stored()).toBe('B')
    await user.keyboard('r') // earlier letter: ignored
    expect(stored()).toBe('B')

    // Typing in a text field never changes the hovered cell.
    await user.type(screen.getByRole('searchbox', { name: 'Aufgaben durchsuchen' }), 'a')
    expect(stored()).toBe('B')
    await user.clear(screen.getByRole('searchbox', { name: 'Aufgaben durchsuchen' }))

    // Without hover, the focused cell receives the keys.
    await user.unhover(cell())
    cell().focus()
    await user.keyboard('a')
    expect(stored()).toBe('A')
  })

  it('flags invalid accountability but keeps the task editable', async () => {
    const { user } = setup()
    const strategy = () => navigation().getByRole('button', { name: PLANNING })
    expect(strategy()).not.toHaveTextContent('unvollständig')
    expect(screen.getByTestId('validation-summary')).toHaveTextContent('Vollständig: Jede Aufgabe hat genau ein V und mindestens ein A')

    // PL was the only A: now two roles have V and nobody executes.
    await chooseCell(user, anchorCell('PL'), /^V\s*Ergebnisverantwortung$/)
    const chip = () => screen.getByTestId('validation-summary')
    expect(chip()).toHaveAccessibleName('1 unvollständig: 1 mit mehreren V, 1 ohne A')
    // The sidebar counts the incomplete tasks of each Themenbereich.
    expect(strategy()).toHaveTextContent('1 unvollständig')
    expect(chip()).toHaveAttribute('aria-pressed', 'false')
    expect(
      row('RACI-01-001').getByRole('img', {
        name: 'Mehrere ergebnisverantwortliche Rollen (V): GF, PL; Keine ausführende Rolle (A) zugeordnet',
      }),
    ).toBeInTheDocument()

    // The chip shows only the incomplete tasks while pressed.
    await user.click(chip())
    expect(chip()).toHaveAttribute('aria-pressed', 'true')
    expect(rows()).toHaveLength(1)
    await user.click(chip())
    expect(rows()).toHaveLength(TOTAL)

    await chooseCell(user, anchorCell('GF'), /^Keine$/)
    await chooseCell(user, anchorCell('PL'), /^Keine$/)
    expect(row('RACI-01-001').getByRole('img', { name: /^Keine ergebnisverantwortliche Rolle \(V\) zugeordnet/ })).toBeInTheDocument()

    // V/A alone fulfils both rules.
    await chooseCell(user, anchorCell('MK'), /^V\s*A\s*Verantwortet und führt aus$/)
    expect(row('RACI-01-001').queryByRole('img')).toBeNull()
    expect(screen.getByTestId('validation-summary')).toHaveTextContent('Jede Aufgabe hat genau ein V und mindestens ein A')
  })

  it('edits, moves, duplicates and deletes a task from the details panel', async () => {
    const { user } = setup()
    await user.click(row('RACI-01-001').getByRole('button', { name: `Details zu „${TASK}“` }))
    const panel = within(screen.getByRole('complementary', { name: 'Aufgabendetails' }))
    expect(panel.getByText('1.1')).toHaveAttribute('title', 'ID RACI-01-001')

    await user.type(panel.getByLabelText('Beschreibung'), 'Mit Beschreibung')
    expect(storedDocument().sections[0].tasks[0].description).toBe('Mit Beschreibung')

    await user.click(panel.getByRole('button', { name: 'Duplizieren' }))
    const copy = storedDocument().sections[0].tasks[1]
    expect(copy).toMatchObject({ id: 'RACI-01-007', title: TASK, description: 'Mit Beschreibung', status: 'Entwurf' })

    // The duplicate is now selected; move it to another section.
    await user.click(panel.getByRole('combobox', { name: 'Themenbereich' }))
    await user.click(await screen.findByRole('option', { name: 'Launch und Betrieb' }))
    const launch = storedDocument().sections[5].tasks
    expect(launch.at(-1).id).toBe('RACI-01-007')
    expect(storedDocument().sections[0].tasks.map((t: { id: string }) => t.id)).not.toContain('RACI-01-007')

    await user.click(panel.getByRole('button', { name: 'Löschen' }))
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Löschen' }))
    expect(document.querySelector('tr[data-task-id="RACI-01-007"]')).toBeNull()

    await user.click(await screen.findByRole('button', { name: 'Rückgängig' }))
    expect(storedDocument().sections[5].tasks.at(-1).id).toBe('RACI-01-007')
  })

  it('rejects an invalid import without changing the data', async () => {
    const { user } = setup()
    await chooseCell(user, anchorCell('MK'), /^A\s*Ausführung$/)
    const before = localStorage.getItem(STORAGE_KEY)

    const file = new File(['{"schema":"raci-matrix/v1","title":"x"}'], 'kaputt.json', { type: 'application/json' })
    await user.upload(screen.getByTestId('import-file-input'), file)

    const dialog = within(await screen.findByRole('dialog', { name: 'Import fehlgeschlagen' }))
    expect(dialog.getByText(/„roles“: Pflichtfeld fehlt/)).toBeInTheDocument()
    expect(localStorage.getItem(STORAGE_KEY)).toBe(before)
    expect(rows()).toHaveLength(TOTAL)
  })
})

describe('general RACI editor', { timeout: 30_000 }, () => {
  const tableArea = () => within(screen.getByTestId('raci-table-scroll'))
  const sidebarMenu = async (user: ReturnType<typeof userEvent.setup>, title: string, item: string) => {
    await user.click(navigation().getByRole('button', { name: `Aktionen für Themenbereich „${title}“` }))
    await user.click(await screen.findByRole('menuitem', { name: item }))
  }
  const roleMenu = async (user: ReturnType<typeof userEvent.setup>, header: string, item: string) => {
    await user.click(within(screen.getByRole('columnheader', { name: header })).getByRole('button'))
    await user.click(await screen.findByRole('menuitem', { name: item }))
  }

  it('starts empty and builds a matrix: Themenbereich, role and first row', async () => {
    const { user } = setup({ empty: true })
    expect(screen.getByRole('heading', { level: 1, name: 'Neue Verantwortungsmatrix' })).toBeInTheDocument()
    expect(screen.getByText('Noch keine Themenbereiche')).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Zeile hinzufügen' })[0]).toBeDisabled()

    await user.click(navigation().getByRole('button', { name: 'Neuer Themenbereich' }))
    let dialog = within(await screen.findByRole('dialog'))
    await user.type(dialog.getByLabelText(/Titel/), 'Projektstart')
    await user.click(dialog.getByRole('radio', { name: 'Start' }))
    await user.click(dialog.getByRole('button', { name: 'Themenbereich anlegen' }))
    expect(screen.getByRole('heading', { level: 2, name: 'Projektstart' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Rolle hinzufügen' }))
    dialog = within(await screen.findByRole('dialog'))
    await user.click(dialog.getByRole('button', { name: 'Rolle anlegen' }))
    expect(dialog.getByText('Bitte ein Kürzel eingeben.')).toBeInTheDocument()
    await user.type(dialog.getByLabelText(/Kürzel/), 'PO')
    await user.type(dialog.getByLabelText(/Name/), 'Product Owner')
    await user.click(dialog.getByRole('button', { name: 'Rolle anlegen' }))
    expect(screen.getByRole('columnheader', { name: 'Product Owner (PO)' })).toBeInTheDocument()

    await user.click(tableArea().getByRole('button', { name: 'Zeile hinzufügen' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    await user.keyboard('Kick-off planen{Enter}')

    expect(row('RACI-01-001').getByRole('button', { name: /^PO für „Kick-off planen“/ })).toHaveAccessibleName(
      /: Keine Zuordnung$/,
    )
    expect(storedDocument()).toMatchObject({
      schema: 'raci-matrix/v2',
      roles: [{ id: 'PO', name: 'Product Owner' }],
      sections: [
        { id: 'S01', title: 'Projektstart', icon: 'rocket', tasks: [{ id: 'RACI-01-001', assignments: { PO: '' } }] },
      ],
    })
  })

  it('edits a role: a new abbreviation is applied to all assignments', async () => {
    const { user } = setup()
    await roleMenu(user, 'Geschäftsführung (GF)', 'Rolle bearbeiten…')
    const dialog = within(await screen.findByRole('dialog'))
    await user.clear(dialog.getByLabelText(/Kürzel/))
    await user.type(dialog.getByLabelText(/Kürzel/), 'PL')
    await user.click(dialog.getByRole('button', { name: 'Speichern' }))
    expect(dialog.getByText('Das Kürzel „PL“ ist bereits vergeben.')).toBeInTheDocument()
    await user.clear(dialog.getByLabelText(/Kürzel/))
    await user.type(dialog.getByLabelText(/Kürzel/), 'CEO')
    await user.click(dialog.getByRole('button', { name: 'Speichern' }))

    expect(screen.getByRole('columnheader', { name: 'Geschäftsführung (CEO)' })).toBeInTheDocument()
    const assignments = storedDocument().sections[0].tasks[0].assignments
    expect(Object.keys(assignments)[0]).toBe('CEO')
    expect(assignments).not.toHaveProperty('GF')
  })

  it('moves and deletes a role; deleting can be undone', async () => {
    const { user } = setup()
    await roleMenu(user, 'Projektleitung (PL)', 'Nach links')
    expect(storedDocument().roles.slice(0, 2).map((r: { id: string }) => r.id)).toEqual(['PL', 'GF'])

    await roleMenu(user, 'Datenschutz (DSB)', 'Rolle löschen…')
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Löschen' }))
    expect(screen.queryByRole('columnheader', { name: 'Datenschutz (DSB)' })).toBeNull()
    expect(storedDocument().sections[0].tasks[0].assignments).not.toHaveProperty('DSB')

    const toastElement = (await screen.findByText('Rolle gelöscht')).closest<HTMLElement>('[data-sonner-toast]')!
    await user.click(within(toastElement).getByRole('button', { name: 'Rückgängig' }))
    expect(screen.getByRole('columnheader', { name: 'Datenschutz (DSB)' })).toBeInTheDocument()
  })

  it('edits and deletes Themenbereiche, moving their tasks', async () => {
    const { user } = setup()
    await sidebarMenu(user, 'Inhalte', 'Bearbeiten…')
    let dialog = within(await screen.findByRole('dialog'))
    await user.clear(dialog.getByLabelText(/Titel/))
    await user.type(dialog.getByLabelText(/Titel/), 'Texte und Bilder')
    await user.click(dialog.getByRole('radio', { name: 'Wissen' }))
    await user.click(dialog.getByRole('button', { name: 'Speichern' }))
    expect(storedDocument().sections[2]).toMatchObject({ id: 'S03', title: 'Texte und Bilder', icon: 'book-open' })

    await sidebarMenu(user, 'Texte und Bilder', 'Löschen…')
    dialog = within(await screen.findByRole('alertdialog'))
    expect(dialog.getByRole('radio', { name: 'Verschieben nach' })).toBeChecked()
    await user.click(dialog.getByRole('button', { name: 'Löschen' }))

    expect(navigation().queryByRole('button', { name: /^Texte und Bilder/ })).toBeNull()
    // The tasks moved to the first other Themenbereich.
    const moved = SAMPLE.sections[0]!.tasks.length + SAMPLE.sections[2]!.tasks.length
    expect(navigation().getByRole('button', { name: PLANNING })).toHaveTextContent(String(moved))
    expect(rows()).toHaveLength(TOTAL)
  })

  it('edits the document title and the task statuses', async () => {
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: 'Dokumenteinstellungen' }))
    const dialog = within(await screen.findByRole('dialog'))
    await user.clear(dialog.getByLabelText(/Titel/))
    await user.type(dialog.getByLabelText(/Titel/), 'RACI Projekt X')
    await user.clear(dialog.getByRole('textbox', { name: 'Status 1' }))
    await user.type(dialog.getByRole('textbox', { name: 'Status 1' }), 'Offen')
    await user.click(dialog.getByRole('button', { name: 'Speichern' }))

    expect(screen.getByRole('heading', { level: 1, name: 'RACI Projekt X' })).toBeInTheDocument()
    const stored = storedDocument()
    expect(stored.workflow).toMatchObject({ recommendedStatuses: ['Offen', 'In Diskussion', 'Abgestimmt', 'Beschlossen'], defaultTaskStatus: 'Offen' })
    expect(stored.sections[0].tasks[0].status).toBe('Offen')
  })

  it('replaces the matrix with a new empty one after confirmation', async () => {
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: 'Weitere Aktionen' }))
    await user.click(await screen.findByRole('menuitem', { name: 'Neue leere Matrix…' }))
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Neue Matrix' }))
    expect(rows()).toHaveLength(0)
    expect(screen.getByText('Noch keine Themenbereiche')).toBeInTheDocument()
    expect(storedDocument()).toMatchObject({ title: 'Neue Verantwortungsmatrix', roles: [], sections: [] })
  })

  it('collapses the sidebar to an icon bar that still navigates, and remembers it', async () => {
    const { user, unmount } = setup()
    await user.click(screen.getByRole('button', { name: 'Seitenleiste einklappen' }))
    expect(screen.queryByRole('searchbox', { name: 'Aufgaben durchsuchen' })).toBeNull()
    await user.click(navigation().getByRole('button', { name: `Inhalte (${SAMPLE.sections[2]!.tasks.length})` }))
    expect(screen.getByRole('heading', { level: 2, name: 'Inhalte' })).toBeInTheDocument()

    unmount()
    setup()
    expect(screen.getByRole('button', { name: 'Seitenleiste ausklappen' })).toBeInTheDocument()
    await userEvent.setup().click(screen.getByRole('button', { name: 'Suche' }))
    expect(screen.getByRole('searchbox', { name: 'Aufgaben durchsuchen' })).toHaveFocus()
  })

  it('shows a status other than the default on the task, changes it in the row and filters by status', async () => {
    const { user } = setup()
    const statusButton = (taskId: string) => row(taskId).queryByRole('button', { name: /^Status von/ })
    // Entwurf is the default status: the row does not show it.
    expect(statusButton('RACI-01-001')).toBeNull()

    await setStatusFromMenu(user, 'RACI-01-001', TASK, 'In Diskussion')
    expect(statusButton('RACI-01-001')).toHaveTextContent('In Diskussion')
    expect(storedDocument().sections[0].tasks[0].status).toBe('In Diskussion')
    expect(screen.queryByRole('complementary', { name: 'Aufgabendetails' })).toBeNull() // row not selected

    const inDiscussion = TASKS.filter((t) => t.status === 'In Diskussion' || t.id === 'RACI-01-001').map((t) => t.id)
    await user.click(screen.getByRole('button', { name: 'Status-Filter: Alle' }))
    const option = await screen.findByRole('menuitemcheckbox', { name: /In Diskussion/ })
    expect(option).toHaveTextContent(String(inDiscussion.length))
    await user.click(option)
    await user.keyboard('{Escape}')
    expect([...rows()].map((r) => r.getAttribute('data-task-id'))).toEqual(inDiscussion)
    expect(screen.getByRole('button', { name: 'Status-Filter: In Diskussion' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Status-Filter: In Diskussion' }))
    await user.click(await screen.findByRole('menuitem', { name: 'Alle Status anzeigen' }))
    expect(rows()).toHaveLength(TOTAL)

    // Back to the default via the status in the row: it disappears again.
    await user.click(statusButton('RACI-01-001')!)
    await user.click(await screen.findByRole('menuitemradio', { name: 'Entwurf' }))
    expect(statusButton('RACI-01-001')).toBeNull()
    expect(storedDocument().sections[0].tasks[0].status).toBe('Entwurf')
  })

  it('offers drag handles for tasks and sections, disabled for tasks while filtering', async () => {
    const { user } = setup()
    const handle = () => row('RACI-01-001').getByRole('button', { name: `„${TASK}“ verschieben` })
    expect(handle()).toBeEnabled()
    expect(navigation().getAllByRole('button', { name: /^Themenbereich „.*“ verschieben$/ })).toHaveLength(SECTIONS)

    await user.type(screen.getByRole('searchbox', { name: 'Aufgaben durchsuchen' }), 'Erfolgskriterien')
    await waitFor(() => expect(handle()).toBeDisabled())
    expect(handle()).toHaveAttribute('title', 'Sortieren ist nur ohne Suche und Filter möglich')
  })

  it('toggles the theme: the OS setting is the default, the toggle overrides it', async () => {
    // The test environment reports a dark OS theme.
    const { user, unmount } = setup()
    expect(document.documentElement.dataset.theme).toBeUndefined()

    await user.click(screen.getByRole('button', { name: 'Helle Darstellung' }))
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(localStorage.getItem('raci-editor/ui/theme')).toBe('light')

    unmount()
    setup()
    expect(document.documentElement.dataset.theme).toBe('light')
    // Back to the OS theme: the override is removed and the app follows the OS again.
    await userEvent.setup().click(screen.getByRole('button', { name: 'Dunkle Darstellung' }))
    expect(document.documentElement.dataset.theme).toBeUndefined()
    expect(localStorage.getItem('raci-editor/ui/theme')).toBeNull()
  })

  it('gives a role the decision authority (E) via the cell menu, the E key and the details panel', async () => {
    const { user } = setup()
    const cell = (role: string) => row('RACI-01-001').getByRole('button', { name: new RegExp(`^${role} für`) })
    const stored = () => storedDocument().sections[0].tasks[0].decisionAuthority

    await user.click(cell('MK'))
    await user.click(await screen.findByRole('menuitemcheckbox', { name: /Entscheidungsbefugnis/ }))
    expect(stored()).toBe('MK')
    expect(cell('MK')).toHaveAccessibleName(/, Entscheidungsbefugnis \(E\)$/)
    expect(cell('MK')).toHaveAccessibleName(/: B – Beratung, /) // value unchanged

    // Giving E to another role (here via the E key on a hovered cell) takes it from MK.
    await user.hover(cell('DSB'))
    await user.keyboard('e')
    expect(stored()).toBe('DSB')
    expect(cell('MK')).not.toHaveAccessibleName(/Entscheidungsbefugnis/)

    await user.click(row('RACI-01-001').getByRole('button', { name: `Details zu „${TASK}“` }))
    const panel = within(screen.getByRole('complementary', { name: 'Aufgabendetails' }))
    expect(panel.getByRole('combobox', { name: 'Entscheidet' })).toHaveTextContent('Datenschutz (DSB)')
    await user.click(panel.getByRole('combobox', { name: 'Entscheidet' }))
    await user.click(await screen.findByRole('option', { name: /Niemand/ }))
    expect(storedDocument().sections[0].tasks[0]).not.toHaveProperty('decisionAuthority')
  })

  it('filters by the role with V, also combined with the decision filter', async () => {
    const { user } = setup()
    const accountable = (roleId: string) =>
      storedDocument()
        .sections.flatMap((s: { tasks: { id: string; assignments: Record<string, string> }[] }) => s.tasks)
        .filter((t: { assignments: Record<string, string> }) => ['V', 'V/A'].includes(t.assignments[roleId] ?? ''))
        .map((t: { id: string }) => t.id)
    // RACI-01-001 gets no V at all.
    await chooseCell(user, anchorCell('GF'), /^B\s*Beratung$/)
    const expected = accountable('DSB')

    await user.click(screen.getByRole('button', { name: 'Verantwortungs-Filter: Alle' }))
    const option = await screen.findByRole('menuitemcheckbox', { name: /DSB verantwortet/ })
    expect(option).toHaveTextContent(String(expected.length))
    await user.click(option)
    expect(await screen.findByRole('menuitemcheckbox', { name: /Ohne Verantwortung/ })).toHaveTextContent('1')
    await user.keyboard('{Escape}')
    expect([...rows()].map((r) => r.getAttribute('data-task-id'))).toEqual(expected)
    expect(screen.getByRole('button', { name: 'Verantwortungs-Filter: DSB verantwortet' })).toHaveTextContent('DSB verantwortet')

    // Together with E: DSB is accountable and PL decides (PL has E nowhere else).
    await user.hover(row(expected[0]!).getByRole('button', { name: /^PL für/ }))
    await user.keyboard('e')
    await user.click(screen.getByRole('button', { name: 'Entscheidungs-Filter: Alle' }))
    await user.click(await screen.findByRole('menuitemcheckbox', { name: /PL entscheidet/ }))
    await user.keyboard('{Escape}')
    expect([...rows()].map((r) => r.getAttribute('data-task-id'))).toEqual([expected[0]])

    await user.click(screen.getByRole('button', { name: 'Verantwortungs-Filter: DSB verantwortet' }))
    await user.click(await screen.findByRole('menuitem', { name: 'Alle anzeigen' }))
    expect(screen.getByRole('button', { name: 'Verantwortungs-Filter: Alle' })).toBeInTheDocument()
  })

  it('filters by decision authority and explains the letters in the legend', async () => {
    const { user } = setup()
    // PL gets E on 1.2 (it was GF's) and has it nowhere else.
    await user.hover(row('RACI-01-002').getByRole('button', { name: /^PL für/ }))
    await user.keyboard('e')

    await user.click(screen.getByRole('button', { name: 'Entscheidungs-Filter: Alle' }))
    const option = await screen.findByRole('menuitemcheckbox', { name: /PL entscheidet/ })
    expect(option).toHaveTextContent('1')
    await user.click(option)
    await user.keyboard('{Escape}')
    expect([...rows()].map((r) => r.getAttribute('data-task-id'))).toEqual(['RACI-01-002'])

    // The legend sits collapsed in the sidebar.
    const legend = within(screen.getByRole('region', { name: 'Legende' }))
    expect(legend.queryByText('Ergebnisverantwortung')).toBeNull()
    await user.click(legend.getByRole('button', { name: 'Legende' }))
    for (const text of ['Ergebnisverantwortung', 'Ausführung', 'Entscheidungsbefugnis', 'Beratung', 'Information']) {
      expect(legend.getByText(text)).toBeInTheDocument()
    }
    expect(
      legend.getByText(
        'Verantwortet, dass das vereinbarte Arbeitsergebnis vollständig und in der erforderlichen Qualität vorliegt.',
      ),
    ).toBeInTheDocument()
    expect(legend.getByText('Trifft eine ausdrücklich benannte verbindliche Entscheidung oder Freigabe.')).toBeInTheDocument()
    expect(legend.getByText(/^Zuordnungsregeln:/).parentElement).toHaveTextContent(
      'Je Aufgabe genau eine Rolle mit V und mindestens eine Rolle mit A. Beide können zusammenfallen.',
    )
    expect(legend.getByRole('heading', { name: 'Kombinationen' })).toBeInTheDocument()
    for (const text of [
      'Verantwortet das Ergebnis und führt die Aufgabe selbst aus.',
      'Verantwortet das Ergebnis und trifft die benannte Entscheidung.',
      'Führt die Aufgabe aus und trifft die benannte Entscheidung.',
      'Verantwortet das Ergebnis, führt die Aufgabe aus und trifft die benannte Entscheidung.',
    ]) {
      expect(legend.getByText(text)).toBeInTheDocument()
    }
    expect(localStorage.getItem('raci-editor/ui/legend-open')).toBe('1')
  })
})

describe('letters V, A, E, B, I', { timeout: 30_000 }, () => {
  const cell = (role: string, taskId = 'RACI-01-001') =>
    row(taskId).getByRole('button', { name: new RegExp(`^${role} für`) })
  const task = () => storedDocument().sections[0].tasks[0]
  const openCell = async (user: ReturnType<typeof userEvent.setup>, role: string) => {
    await user.click(cell(role))
    return screen.findByRole('menu')
  }

  it('offers single values and the combinations with E in the cell menu', async () => {
    const { user } = setup()
    let menu = within(await openCell(user, 'GF'))
    expect(menu.getAllByRole('menuitemradio').map((item) => item.textContent)).toEqual([
      'VErgebnisverantwortung',
      'AAusführung',
      'BBeratung',
      'IInformation',
      '–Keine',
      'VAVerantwortet und führt aus',
      'VEVerantwortet und entscheidet',
      'AEFührt aus und entscheidet',
      'VAEVerantwortet, führt aus und entscheidet',
    ])
    expect(menu.getByRole('menuitemradio', { name: /^V\s*Ergebnisverantwortung$/ })).toHaveAttribute('aria-checked', 'true')

    // "V E": GF keeps V and gets E.
    await user.click(menu.getByRole('menuitemradio', { name: /^V\s*E\s*Verantwortet und entscheidet$/ }))
    expect(task()).toMatchObject({ decisionAuthority: 'GF', assignments: { GF: 'V' } })
    expect(cell('GF')).toHaveTextContent('VE')
    expect(cell('GF')).toHaveAccessibleName(/: V – Ergebnisverantwortung, Entscheidungsbefugnis \(E\)$/)

    // "A E" on PL takes E from GF.
    await chooseCell(user, anchorCell('PL'), /^A\s*E\s*Führt aus und entscheidet$/)
    expect(task()).toMatchObject({ decisionAuthority: 'PL', assignments: { GF: 'V', PL: 'A' } })
    expect(cell('GF')).toHaveTextContent(/^V$/)

    // A plain value removes E from this role.
    await chooseCell(user, anchorCell('PL'), /^A\s*Ausführung$/)
    expect(task()).not.toHaveProperty('decisionAuthority')

    // The checkbox adds E to any value, e.g. I + E.
    menu = within(await openCell(user, 'UX'))
    expect(menu.getByRole('menuitemcheckbox', { name: /Entscheidungsbefugnis/ })).toHaveTextContent(
      'Für eine benannte Entscheidung oder Freigabe',
    )
    await user.click(menu.getByRole('menuitemcheckbox', { name: /Entscheidungsbefugnis/ }))
    expect(task()).toMatchObject({ decisionAuthority: 'UX', assignments: { UX: 'I' } })
    expect(cell('UX')).toHaveTextContent('IE')

    menu = within(await openCell(user, 'GF'))
    expect(menu.getByRole('menuitemcheckbox', { name: /Entscheidungsbefugnis/ })).toHaveTextContent('liegt bisher bei UX')
    await user.click(menu.getByRole('menuitemradio', { name: /^V\s*A\s*E\s*Verantwortet, führt aus und entscheidet$/ }))
    expect(task()).toMatchObject({ decisionAuthority: 'GF', assignments: { GF: 'V/A', UX: 'I' } })
    expect(cell('GF')).toHaveTextContent('VAE')
  })

  it('explains the cell in its tooltip; E alone never triggers a warning', async () => {
    const { user } = setup()
    await user.click(row('RACI-01-001').getByRole('button', { name: `Details zu „${TASK}“` }))
    const panel = within(screen.getByRole('complementary', { name: 'Aufgabendetails' }))
    for (const group of ['Aufgabe', 'Einordnung', 'Verantwortung']) {
      expect(panel.getByRole('region', { name: group })).toBeInTheDocument()
    }
    expect(within(panel.getByRole('list', { name: 'Zuordnungen' })).getAllByRole('listitem')).toHaveLength(7)
    expect(panel.queryByRole('textbox', { name: /Worüber/ })).toBeNull()

    await chooseCell(user, anchorCell('GF'), /^V\s*E\s*Verantwortet und entscheidet$/)
    expect(cell('GF').dataset.tip).toBe(
      [
        'Geschäftsführung (GF)',
        'Verantwortet das Ergebnis und trifft die benannte Entscheidung.',
        'V – Ergebnisverantwortung',
        'E – Entscheidungsbefugnis',
      ].join('\n'),
    )
    expect(row('RACI-01-001').queryByRole('img')).toBeNull()
    expect(screen.getByTestId('validation-summary')).toHaveTextContent('Jede Aufgabe hat genau ein V und mindestens ein A')
    expect(panel.getByRole('combobox', { name: 'Entscheidet' })).toHaveTextContent('GF')
    expect(task()).not.toHaveProperty('decisionSubject')
  })

  it('converts stored data with the earlier letters once and says so', async () => {
    setup({ text: SAMPLE_V1_TEXT })
    expect(await screen.findByText('Kürzel auf V, A, B umgestellt')).toBeInTheDocument()
    expect(cell('GF')).toHaveAccessibleName(/: V – Ergebnisverantwortung$/) // was A
    expect(cell('PL')).toHaveAccessibleName(/: A – Ausführung$/) // was R
    expect(cell('MK')).toHaveAccessibleName(/: B – Beratung$/) // was C
    expect(storedDocument()).toMatchObject({ schema: 'raci-matrix/v2' })
    expect(task().assignments).toMatchObject({ GF: 'V', PL: 'A', MK: 'B' })
    expect(screen.getByRole('banner')).toHaveTextContent('VAEBI-Editor')
  })

  it('explains the conversion when importing an older file', async () => {
    const { user } = setup({ empty: true })
    const file = new File([SAMPLE_V1_TEXT], 'alt.json', { type: 'application/json' })
    await user.upload(screen.getByTestId('import-file-input'), file)
    const dialog = within(await screen.findByRole('alertdialog'))
    expect(dialog.getByText(/Ältere Datei mit den Kürzeln A, R, C/)).toHaveTextContent('A → V, R → A, C → B')
    await user.click(dialog.getByRole('button', { name: 'Daten ersetzen' }))
    expect(storedDocument()).toMatchObject({ schema: 'raci-matrix/v2' })
    expect(cell('GF')).toHaveTextContent('V')
  })
})

describe('role overview', { timeout: 30_000 }, () => {
  const bar = (roleId: string) => document.querySelector<HTMLElement>(`[data-role-bar="${roleId}"]`)
  const segment = (roleId: string, involvement: string) =>
    bar(roleId)?.querySelector<HTMLElement>(`[data-involvement="${involvement}"]`)
  const showRoles = (user: ReturnType<typeof userEvent.setup>) => user.click(screen.getByRole('radio', { name: 'Rollen' }))
  const rolesTable = () => within(screen.getByRole('table', { name: 'Rollen im Vergleich' }))
  const roleRow = (roleId: string) => {
    const element = document.querySelector<HTMLElement>(`tr[data-role-id="${roleId}"]`)
    if (!element) throw new Error(`role row ${roleId} not found`)
    return within(element)
  }

  it('shows in each column header how the role takes part, for the selected Themenbereich', async () => {
    const { user } = setup()
    // PL: 6 of 37 tasks with V (three of them V/A), 5 with A only.
    expect(segment('PL', 'V')).toHaveStyle({ width: `${(6 / TOTAL) * 100}%` })
    expect(segment('PL', 'A')).toHaveStyle({ width: `${(5 / TOTAL) * 100}%` })
    expect(segment('DSB', 'A')).toBeNull()
    // The column header keeps its name; the bar is decoration.
    expect(screen.getByRole('columnheader', { name: 'Projektleitung (PL)' })).toBeInTheDocument()

    // In "Konzept und Design" (7 tasks) UX has V in 5.
    await user.click(navigation().getByRole('button', { name: /^Konzept und Design/ }))
    expect(segment('UX', 'V')).toHaveStyle({ width: `${(5 / 7) * 100}%` })
    // Task filters do not change the bars.
    await user.type(screen.getByRole('searchbox', { name: 'Aufgaben durchsuchen' }), 'Startseite')
    expect(segment('UX', 'V')).toHaveStyle({ width: `${(5 / 7) * 100}%` })
  })

  it('compares all roles and shows per Themenbereich who holds a letter', async () => {
    const { user } = setup()
    await showRoles(user)
    expect(screen.getByRole('heading', { level: 2, name: 'Rollen' })).toBeInTheDocument()
    expect(screen.getByText(`7 Rollen · ${TOTAL} Aufgaben in ${SECTIONS} Themenbereichen`)).toBeInTheDocument()
    expect(rows()).toHaveLength(0) // the matrix is hidden
    expect(roleRow('PL').getAllByRole('cell').map((cell) => cell.textContent)).toEqual([
      'Projektleitung PL',
      '6',
      '8',
      '–',
      '6',
      '20',
      '11 mit V/A',
      '',
    ])
    expect(rolesTable().getAllByRole('row')).toHaveLength(8)

    const grid = () => within(screen.getByRole('table', { name: /je Themenbereich$/ }))
    const firstSection = () => grid().getByRole('rowheader', { name: PLANNING }).closest('tr')!
    expect(screen.getByRole('table', { name: 'Ergebnisverantwortung je Themenbereich' })).toBeInTheDocument()
    expect([...firstSection().querySelectorAll('td')].map((cell) => cell.textContent)).toEqual(['2', '4', '–', '–', '–', '–', '–'])
    await user.click(screen.getByRole('radio', { name: 'Führt aus' }))
    expect(screen.getByRole('table', { name: 'Ausführung je Themenbereich' })).toBeInTheDocument()
    expect([...firstSection().querySelectorAll('td')].map((cell) => cell.textContent)).toEqual(['–', '5', '1', '–', '–', '–', '–'])
    expect(firstSection().querySelectorAll('td > div')[1]).toHaveAttribute(
      'title',
      'Projektleitung (PL): 5 von 6 Aufgaben mit A',
    )

    // A single Themenbereich: the counts follow it, the grid per Themenbereich is not needed.
    await user.click(navigation().getByRole('button', { name: /^Konzept und Design/ }))
    expect(screen.getByText('7 Rollen · 7 Aufgaben in „Konzept und Design“')).toBeInTheDocument()
    expect(roleRow('UX').getAllByRole('cell')[1]).toHaveTextContent('5')
    expect(screen.queryByRole('table', { name: /je Themenbereich$/ })).toBeNull()
  })

  it('opens a page per role with its tasks per letter and who else holds V, A and E', async () => {
    const { user } = setup()
    await showRoles(user)
    await user.click(roleRow('PL').getByRole('button', { name: 'Projektleitung PL' }))
    const heading = () => within(screen.getByRole('main')).getByRole('heading', { level: 2 })
    expect(heading()).toHaveTextContent('RollenProjektleitung PL')
    expect(screen.queryByRole('table', { name: 'Rollen im Vergleich' })).toBeNull()
    expect(screen.getByRole('listitem', { name: 'Verantwortet (V): 6' })).toBeInTheDocument()
    expect(screen.getByRole('listitem', { name: 'Entscheidet (E): 0' })).toBeInTheDocument()
    expect(screen.getByTestId('role-working')).toHaveTextContent(`Arbeitet an 11 von ${TOTAL} Aufgaben mit (V oder A)`)

    // Per Themenbereich: "Launch und Betrieb" has 2 tasks with V for PL.
    const perSection = within(screen.getByRole('table', { name: 'PL je Themenbereich' }))
    const launch = perSection.getByRole('rowheader', { name: /^Launch und Betrieb/ }).closest('tr')!
    expect(launch.querySelector('td')).toHaveTextContent('2')

    // The tasks per letter; V first, letters without tasks cannot be chosen.
    const taskRows = () => document.querySelectorAll<HTMLElement>('tr[data-role-task]')
    expect(screen.getByRole('table', { name: 'Aufgaben mit V' })).toBeInTheDocument()
    expect(taskRows()).toHaveLength(6)
    expect(screen.getByRole('radio', { name: /Entscheidet/ })).toBeDisabled()
    // 1.3 comes first: PL has V/A there, nobody decides.
    const first = within(taskRows()[0]!)
    expect(first.getByRole('button', { name: 'Projektteam und Rollen besetzen' })).toBeInTheDocument()
    expect([...taskRows()[0]!.querySelectorAll('td')].slice(2).map((cell) => cell.textContent)).toEqual(['PL', 'PL', '–'])
    await user.click(screen.getByRole('radio', { name: /Führt aus/ }))
    expect(taskRows()).toHaveLength(8)

    // Next and previous role, back to the list.
    await user.click(screen.getByRole('button', { name: 'Nächste Rolle: Marketing' }))
    expect(heading()).toHaveTextContent('Marketing MK')
    expect(screen.getByRole('table', { name: 'Aufgaben mit V' })).toBeInTheDocument() // tab starts fresh
    await user.click(within(heading()).getByRole('button', { name: 'Rollen' }))
    expect(screen.getByRole('table', { name: 'Rollen im Vergleich' })).toBeInTheDocument()
    // The first role has no previous one.
    await user.click(roleRow('GF').getByRole('button', { name: 'Geschäftsführung GF' }))
    expect(screen.getByRole('button', { name: 'Vorherige Rolle' })).toBeDisabled()
    // Clicking "Rollen" in the header again also leads back to the list.
    await showRoles(user)
    expect(screen.getByRole('table', { name: 'Rollen im Vergleich' })).toBeInTheDocument()
  })

  it('jumps from a role page to the task in the matrix', async () => {
    const { user } = setup()
    // With a search active, the task is still shown: the filter is cleared.
    await user.type(screen.getByRole('searchbox', { name: 'Aufgaben durchsuchen' }), 'Quokka')
    await waitFor(() => expect(rows()).toHaveLength(0))
    await showRoles(user)
    // GF has V in the anchor task, its first task with V.
    await user.click(roleRow('GF').getByRole('button', { name: 'Geschäftsführung GF' }))
    await user.click(screen.getByRole('button', { name: TASK }))
    expect(screen.getByRole('radio', { name: 'Aufgaben' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('searchbox', { name: 'Aufgaben durchsuchen' })).toHaveValue('')
    expect(rows()).toHaveLength(TOTAL)
    // Shown and highlighted in the matrix; the details stay closed.
    expect(document.querySelector('tr[data-task-id="RACI-01-001"] > th')).toHaveClass('animate-row-flash')
    expect(screen.queryByRole('complementary', { name: 'Aufgabendetails' })).toBeNull()
  })

  it('opens the role page from the column menu and returns to the matrix when searching', async () => {
    const { user } = setup()
    await user.click(row('RACI-01-001').getByRole('button', { name: `Details zu „${TASK}“` }))
    await user.click(within(screen.getByRole('columnheader', { name: 'Marketing (MK)' })).getByRole('button'))
    await user.click(await screen.findByRole('menuitem', { name: 'Rollenseite' }))
    expect(within(screen.getByRole('main')).getByRole('heading', { level: 2 })).toHaveTextContent('Marketing MK')
    expect(screen.getByRole('radio', { name: 'Rollen' })).toHaveAttribute('aria-checked', 'true')
    // The task selection belongs to the matrix.
    expect(screen.queryByRole('complementary', { name: 'Aufgabendetails' })).toBeNull()

    await user.type(screen.getByRole('searchbox', { name: 'Aufgaben durchsuchen' }), 'Budget')
    expect(screen.getByRole('radio', { name: 'Aufgaben' })).toHaveAttribute('aria-checked', 'true')
    await waitFor(() => expect(rows().length).toBeGreaterThan(0))
    expect(screen.queryByRole('complementary', { name: 'Aufgabendetails' })).toBeNull()
  })

  it('invites to add a role when there is none', async () => {
    const { user } = setup({ empty: true })
    await showRoles(user)
    expect(screen.getByText('Noch keine Rollen angelegt.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Rolle hinzufügen' }))
    expect(await screen.findByRole('dialog')).toHaveTextContent('Rolle anlegen')
  })
})

describe('folding Themenbereiche and compact rows', { timeout: 30_000 }, () => {
  const table = () => within(screen.getByTestId('raci-table-scroll'))
  const sectionHeader = (title: RegExp) => table().getByRole('button', { name: title })
  const STRATEGY = PLANNING
  const s01 = SAMPLE.sections[0]!.tasks.length

  it('numbers the Themenbereich rows, counts incomplete tasks, folds them and remembers it', async () => {
    const { user, unmount } = setup()
    // The number is decoration: the button's name starts with the title.
    expect(sectionHeader(STRATEGY)).toHaveTextContent(new RegExp(`^1Planung und Steuerung${s01} Aufgaben$`))
    expect(sectionHeader(/^Launch und Betrieb/)).toHaveTextContent(/^6Launch und Betrieb/)
    // Make one task in the first Themenbereich incomplete.
    await chooseCell(user, anchorCell('PL'), /^V\s*Ergebnisverantwortung$/)
    expect(sectionHeader(STRATEGY)).toHaveAttribute('aria-expanded', 'true')
    expect(sectionHeader(STRATEGY)).toHaveTextContent('1 unvollständig')

    await user.click(sectionHeader(STRATEGY))
    expect(sectionHeader(STRATEGY)).toHaveAttribute('aria-expanded', 'false')
    expect(rows()).toHaveLength(TOTAL - s01)
    expect(sectionHeader(STRATEGY)).toHaveTextContent('1 unvollständig')
    expect(JSON.parse(localStorage.getItem('raci-editor/ui/collapsed-sections')!)).toEqual(['S01'])

    unmount()
    setup()
    expect(rows()).toHaveLength(TOTAL - s01)
    await userEvent.setup().click(sectionHeader(STRATEGY))
    expect(rows()).toHaveLength(TOTAL)
  })

  it('folds and unfolds all Themenbereiche at once', async () => {
    const { user } = setup()
    await user.click(table().getByRole('button', { name: 'Alle Themenbereiche einklappen' }))
    expect(rows()).toHaveLength(0)
    expect(document.querySelectorAll('tbody button[aria-expanded="false"]')).toHaveLength(SECTIONS)
    await user.click(table().getByRole('button', { name: 'Alle Themenbereiche ausklappen' }))
    expect(rows()).toHaveLength(TOTAL)
  })

  it('shows every Themenbereich with matches while searching or filtering', async () => {
    const { user } = setup()
    await user.click(table().getByRole('button', { name: 'Alle Themenbereiche einklappen' }))
    await user.type(screen.getByRole('searchbox', { name: 'Aufgaben durchsuchen' }), 'Erfolgskriterien')
    await waitFor(() => expect(rows().length).toBeGreaterThan(0))
    expect(row('RACI-01-001').getByRole('textbox', { name: /^Bezeichnung von/ })).toBeInTheDocument()
    expect(sectionHeader(STRATEGY)).toBeDisabled()
    expect(table().getByRole('button', { name: /Alle Themenbereiche/ })).toBeDisabled()

    await user.click(screen.getByRole('button', { name: 'Suche löschen' }))
    await waitFor(() => expect(rows()).toHaveLength(0)) // folded again
  })

  it('unfolds the Themenbereich of a task that is jumped to', async () => {
    const { user } = setup()
    await user.click(sectionHeader(STRATEGY))
    await user.click(screen.getByRole('radio', { name: 'Rollen' }))
    await user.click(within(document.querySelector<HTMLElement>('tr[data-role-id="GF"]')!).getByRole('button'))
    await user.click(screen.getByRole('button', { name: TASK }))
    expect(sectionHeader(STRATEGY)).toHaveAttribute('aria-expanded', 'true')
    expect(row('RACI-01-001').getByRole('textbox', { name: /^Bezeichnung von/ })).toBeInTheDocument()
  })

  it('switches to compact rows: status dot and title only, remembered', async () => {
    const { user, unmount } = setup()
    const toggle = () => table().getByRole('button', { name: 'Kompakte Zeilen' })
    expect(row('RACI-01-001').getByRole('textbox', { name: /^Ergebnis von/ })).toBeInTheDocument()
    expect(toggle()).toHaveAttribute('aria-pressed', 'false')

    await user.click(toggle())
    expect(toggle()).toHaveAttribute('aria-pressed', 'true')
    expect(row('RACI-01-001').queryByRole('textbox', { name: /^Ergebnis von/ })).toBeNull()
    // Like in full rows, only a status other than the default shows, here as a dot.
    expect(row('RACI-01-001').queryByRole('button', { name: /^Status von/ })).toBeNull()
    await setStatusFromMenu(user, 'RACI-01-001', TASK, 'Beschlossen')
    const status = row('RACI-01-001').getByRole('button', { name: /^Status von/ })
    expect(status).toHaveTextContent('')
    expect(status).toHaveAttribute('title', 'Beschlossen – ändern')
    expect(localStorage.getItem('raci-editor/ui/compact-rows')).toBe('1')

    // The title stays editable.
    const title = row('RACI-01-001').getByRole('textbox', { name: /^Bezeichnung von/ })
    await user.click(title)
    await user.keyboard('{End} (kompakt){Enter}')
    expect(storedDocument().sections[0].tasks[0].title).toBe(`${TASK} (kompakt)`)

    unmount()
    setup()
    expect(row('RACI-01-001').queryByRole('textbox', { name: /^Ergebnis von/ })).toBeNull()
  })
})

describe('documentation for Confluence', { timeout: 30_000 }, () => {
  const openDocs = (user: ReturnType<typeof userEvent.setup>) =>
    user.click(screen.getByRole('radio', { name: 'Dokumentation' }))
  const main = () => within(screen.getByRole('main'))
  const PAGE = 'Website-Relaunch Musterfirma'

  it('shows the page in the look of Confluence: one block per task with its five roles', async () => {
    const { user } = setup()
    await openDocs(user)
    expect(main().getByRole('heading', { level: 2, name: 'Dokumentation' })).toBeInTheDocument()
    expect(main().getByText(`Confluence-Wiki-Markup · ${TOTAL} Aufgaben in ${SECTIONS} Themenbereichen`)).toBeInTheDocument()
    expect(screen.getByTestId('docs-page-title')).toHaveTextContent(PAGE)

    const preview = within(screen.getByRole('article', { name: `Vorschau: ${PAGE}` }))
    expect(preview.getByRole('heading', { level: 2, name: 'Legende' })).toBeInTheDocument()
    expect(preview.getAllByRole('heading', { level: 3 })).toHaveLength(TOTAL)
    const task = preview.getByRole('heading', { level: 3, name: `1.1 ${TASK}` })
    const rows = within(task.nextElementSibling as HTMLElement).getAllByRole('row')
    expect(rows.map((row) => row.textContent)).toEqual([
      'E Entscheidet–',
      'V VerantwortetGeschäftsführung (GF)',
      'A Führt ausProjektleitung (PL)',
      'B BerätMarketing (MK), Datenschutz (DSB)',
      'I Wird informiertRedaktion (RED), Design (UX), Entwicklung (DEV)',
    ])
    // The table of contents lists Legende, Rollen and the Themenbereiche, not every task.
    expect(within(preview.getByRole('navigation', { name: 'Inhalt der Seite' })).getAllByRole('link')).toHaveLength(SECTIONS + 2)
  })

  it('shows the wiki markup to copy, remembers the mode and copies it', async () => {
    const { user, unmount } = setup()
    await openDocs(user)
    await user.click(screen.getByRole('radio', { name: 'Wiki-Markup' }))
    const markup = () => screen.getByRole('textbox', { name: 'Wiki-Markup der Seite' }) as HTMLTextAreaElement
    expect(markup().value.startsWith('{info:title=Stand}\n')).toBe(true)
    expect(markup().value).toContain(`h3. 1.1 ${TASK}\n\n||{status:colour=Green|title=E} Entscheidet|–|`)
    expect(localStorage.getItem('raci-editor/ui/docs-markup')).toBe('1')

    await user.click(screen.getByRole('button', { name: 'Markup kopieren' }))
    expect(await navigator.clipboard.readText()).toBe(markup().value)
    expect(await screen.findByText('Wiki-Markup kopiert')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Seitentitel kopieren' }))
    expect(await navigator.clipboard.readText()).toBe(PAGE)

    unmount()
    const again = setup()
    await openDocs(again.user)
    expect(screen.getByRole('textbox', { name: 'Wiki-Markup der Seite' })).toBeInTheDocument()
  })

  it('adds the matrix and the tasks per role from the menu „Inhalt“ and remembers the choice', async () => {
    const { user, unmount } = setup()
    await openDocs(user)
    const preview = () => within(screen.getByRole('article', { name: `Vorschau: ${PAGE}` }))
    expect(preview().queryByRole('heading', { level: 2, name: 'Matrix' })).toBeNull()

    await user.click(screen.getByRole('button', { name: /^Inhalt: Je Aufgabe/ }))
    await user.click(await screen.findByRole('menuitemcheckbox', { name: /^Matrix/ }))
    await user.click(screen.getByRole('menuitemcheckbox', { name: /^Aufgaben je Rolle/ }))
    // The last part cannot be switched off.
    await user.click(screen.getByRole('menuitemcheckbox', { name: /^Je Aufgabe/ }))
    expect(screen.getByRole('menuitemcheckbox', { name: /^Matrix/ })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('menuitemcheckbox', { name: /^Je Aufgabe/ })).toHaveAttribute('aria-checked', 'false')
    await user.keyboard('{Escape}')

    expect(preview().getByRole('heading', { level: 2, name: 'Matrix' })).toBeInTheDocument()
    expect(preview().getByRole('heading', { level: 3, name: '1 Planung und Steuerung' })).toBeInTheDocument()
    expect(preview().getByRole('heading', { level: 2, name: 'Aufgaben je Rolle' })).toBeInTheDocument()
    expect(preview().getByRole('heading', { level: 3, name: 'Geschäftsführung (GF)' })).toBeInTheDocument()
    expect(preview().queryByRole('heading', { level: 3, name: `1.1 ${TASK}` })).toBeNull()
    expect(screen.getByRole('button', { name: /^Inhalt: Matrix, Aufgaben je Rolle/ })).toBeInTheDocument()
    expect(localStorage.getItem('raci-editor/ui/docs-matrix')).toBe('1')
    expect(localStorage.getItem('raci-editor/ui/docs-tasks')).toBe('0')

    unmount()
    const again = setup()
    await openDocs(again.user)
    expect(within(screen.getByRole('article')).getByRole('heading', { level: 2, name: 'Matrix' })).toBeInTheDocument()
  })

  it('follows the selected Themenbereich; the search leads back to the tasks', async () => {
    const { user } = setup()
    await openDocs(user)
    await user.click(navigation().getByRole('button', { name: /^Konzept und Design/ }))
    expect(main().getByText('Confluence-Wiki-Markup · 7 Aufgaben in „Konzept und Design“')).toBeInTheDocument()
    const preview = within(screen.getByRole('article'))
    expect(preview.getAllByRole('heading', { level: 3 })).toHaveLength(7)
    expect(preview.getByText(/Umfang: Themenbereich „Konzept und Design“/)).toBeInTheDocument()

    await user.type(screen.getByRole('searchbox', { name: 'Aufgaben durchsuchen' }), 'Startseite')
    expect(screen.getByRole('radio', { name: 'Aufgaben' })).toHaveAttribute('aria-checked', 'true')
  })
})

describe('keyboard navigation in the task table', { timeout: 30_000 }, () => {
  const table = () => within(screen.getByTestId('raci-table-scroll'))
  const cell = (taskId: string, role: string) => row(taskId).getByRole('button', { name: new RegExp(`^${role} für`) })
  const taskCell = (taskId: string) => document.querySelector<HTMLElement>(`tr[data-task-id="${taskId}"] > th`)!
  const STRATEGY = PLANNING
  const stored = (index: number) => storedDocument().sections[0].tasks[index]

  it('is a single tab stop; the arrow keys move between cells', async () => {
    const { user } = setup()
    // From the last control of the table header into the table: its first role cell.
    table().getByRole('button', { name: 'Rolle hinzufügen' }).focus()
    await user.tab()
    expect(cell('RACI-01-001', 'GF')).toHaveFocus()
    // One more Tab leaves the table (only one cell is in the tab order).
    await user.tab()
    expect(document.activeElement?.closest('tbody')).toBeNull()
    await user.tab({ shift: true })
    expect(cell('RACI-01-001', 'GF')).toHaveFocus()

    await user.keyboard('{ArrowRight}')
    expect(cell('RACI-01-001', 'PL')).toHaveFocus()
    await user.keyboard('{ArrowDown}')
    expect(cell('RACI-01-002', 'PL')).toHaveFocus()
    await user.keyboard('{ArrowLeft}{ArrowLeft}')
    expect(taskCell('RACI-01-002')).toHaveFocus()
    await user.keyboard('{ArrowUp}{ArrowUp}')
    expect(table().getByRole('button', { name: STRATEGY })).toHaveFocus()
    // Back down in the remembered column.
    await user.keyboard('{ArrowDown}{ArrowRight}{ArrowRight}{ArrowDown}')
    expect(cell('RACI-01-002', 'PL')).toHaveFocus()

    await user.keyboard('{End}')
    expect(cell('RACI-01-002', 'DSB')).toHaveFocus()
    await user.keyboard('{Home}')
    expect(taskCell('RACI-01-002')).toHaveFocus()
    await user.keyboard('{PageDown}')
    expect(table().getByRole('button', { name: /^Konzept und Design/ })).toHaveFocus()
    await user.keyboard('{Control>}{End}{/Control}')
    expect(taskCell(storedDocument().sections[5].tasks.at(-1).id)).toHaveFocus()
    await user.keyboard('{Control>}{Home}{/Control}')
    expect(taskCell('RACI-01-001')).toHaveFocus()
    // The focused cell stays the entry point of the table.
    expect(taskCell('RACI-01-001')).toHaveAttribute('tabindex', '0')
    expect(cell('RACI-01-001', 'GF')).toHaveAttribute('tabindex', '-1')
  })

  it('sets the focused cell with the letters and opens its menu with Enter', async () => {
    const { user } = setup()
    cell('RACI-01-001', 'PL').focus()
    await user.keyboard('b')
    expect(stored(0).assignments.PL).toBe('B')
    await user.keyboard('e')
    expect(stored(0).decisionAuthority).toBe('PL')
    expect(cell('RACI-01-001', 'PL')).toHaveFocus() // the focus stays

    // The mouse makes another cell the target, until the keyboard moves on.
    await user.hover(cell('RACI-01-001', 'MK'))
    await user.keyboard('i')
    expect(stored(0).assignments.MK).toBe('I')
    await user.keyboard('{ArrowDown}v')
    expect(stored(1).assignments.PL).toBe('V')
    expect(stored(0).assignments.MK).toBe('I')

    // Enter opens the menu; the arrow keys then move inside the menu, Escape returns to the cell.
    await user.keyboard('{Enter}')
    const menu = await screen.findByRole('menu')
    await user.keyboard('{ArrowDown}')
    expect(menu).toContainElement(document.activeElement as HTMLElement)
    await user.keyboard('{Escape}')
    await waitFor(() => expect(cell('RACI-01-002', 'PL')).toHaveFocus())
  })

  it('opens details, renames and opens the row menu from the task cell', async () => {
    const { user } = setup()
    taskCell('RACI-01-001').focus()
    await user.keyboard('{Enter}')
    expect(screen.getByRole('complementary', { name: 'Aufgabendetails' })).toBeInTheDocument()
    expect(taskCell('RACI-01-001')).toHaveFocus()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('complementary', { name: 'Aufgabendetails' })).toBeNull()

    await user.keyboard('{F2}')
    expect(row('RACI-01-001').getByRole('textbox', { name: /^Bezeichnung von/ })).toHaveFocus()
    await user.keyboard(' (neu){Enter}')
    expect(stored(0).title).toBe(`${TASK} (neu)`)
    expect(taskCell('RACI-01-001')).toHaveFocus()

    await user.keyboard('{Shift>}{F10}{/Shift}')
    expect(await screen.findByRole('menuitem', { name: 'Umbenennen' })).toBeInTheDocument()
    await user.keyboard('{Escape}')
    await waitFor(() => expect(taskCell('RACI-01-001')).toHaveFocus())
  })

  it('folds and unfolds a Themenbereich from its row', async () => {
    const { user } = setup()
    const header = () => table().getByRole('button', { name: STRATEGY })
    header().focus()
    await user.keyboard('{Enter}')
    expect(header()).toHaveAttribute('aria-expanded', 'false')
    await user.keyboard('{ArrowRight}')
    expect(header()).toHaveAttribute('aria-expanded', 'true')
    await user.keyboard('{ArrowLeft}')
    expect(header()).toHaveAttribute('aria-expanded', 'false')
    // Folded, the next row down is the next Themenbereich.
    await user.keyboard('{ArrowDown}')
    expect(table().getByRole('button', { name: /^Konzept und Design/ })).toHaveFocus()
  })
})

describe('task numbers', { timeout: 30_000 }, () => {
  const panel = () => within(screen.getByRole('complementary', { name: 'Aufgabendetails' }))
  const ids = (sectionIndex: number) => storedDocument().sections[sectionIndex].tasks.map((t: { id: string }) => t.id)

  it('shows a fixed number per task that stays when moving it and can be searched', async () => {
    const { user } = setup()
    expect(row('RACI-01-001').getByText('1.1')).toBeInTheDocument()
    expect(row('RACI-02-007').getByText('2.7')).toBeInTheDocument()

    await user.click(row('RACI-01-001').getByRole('button', { name: `Details zu „${TASK}“` }))
    await user.click(panel().getByRole('combobox', { name: 'Themenbereich' }))
    await user.click(await screen.findByRole('option', { name: 'Konzept und Design' }))
    expect(ids(1).at(-1)).toBe('RACI-01-001')
    expect(row('RACI-01-001').getByText('1.1')).toBeInTheDocument()

    await user.type(screen.getByRole('searchbox', { name: 'Aufgaben durchsuchen' }), '1.1')
    await waitFor(() => expect(rows()).toHaveLength(1))
    expect(rows()[0]).toHaveAttribute('data-task-id', 'RACI-01-001')
  })

  it('gives out new numbers in the current order after confirming, and can undo it', async () => {
    const { user } = setup()
    const renumberDialog = async () => {
      await user.click(screen.getByRole('button', { name: 'Weitere Aktionen' }))
      await user.click(await screen.findByRole('menuitem', { name: 'Nummern neu vergeben…' }))
      return within(await screen.findByRole('alertdialog'))
    }

    // Nothing to do while the numbers follow the order.
    let dialog = await renumberDialog()
    expect(dialog.getByRole('heading', { name: 'Nummern sind fortlaufend' })).toBeInTheDocument()
    await user.click(dialog.getByRole('button', { name: 'Schließen' }))

    // 1.1 moves to the end of Themenbereich 2 and stays selected.
    await user.click(row('RACI-01-001').getByRole('button', { name: `Details zu „${TASK}“` }))
    await user.click(panel().getByRole('combobox', { name: 'Themenbereich' }))
    await user.click(await screen.findByRole('option', { name: 'Konzept und Design' }))

    dialog = await renumberDialog()
    // 1.2 … 1.6 become 1.1 … 1.5, and 1.1 becomes 2.8.
    expect(dialog.getByText(`6 von ${TOTAL} Aufgaben erhalten eine neue Nummer.`)).toBeInTheDocument()
    await user.click(dialog.getByRole('button', { name: 'Neu nummerieren' }))

    expect(ids(0)).toEqual(Array.from({ length: 5 }, (_, i) => `RACI-01-00${i + 1}`))
    expect(ids(1).at(-1)).toBe('RACI-02-008')
    expect(rows()).toHaveLength(TOTAL)
    // The details follow the task to its new number.
    expect(panel().getByText('2.8')).toHaveAttribute('title', 'ID RACI-02-008')

    await user.click(await screen.findByRole('button', { name: 'Rückgängig' }))
    expect(ids(1).at(-1)).toBe('RACI-01-001')
    expect(ids(0)[0]).toBe('RACI-01-002')
    expect(panel().getByText('1.1')).toBeInTheDocument()
  })
})

describe('versions, comparison and printing', { timeout: 30_000 }, () => {
  const openMenuItem = async (user: ReturnType<typeof userEvent.setup>, name: string) => {
    await user.click(screen.getByRole('button', { name: 'Weitere Aktionen' }))
    await user.click(await screen.findByRole('menuitem', { name }))
  }

  beforeEach(() => {
    // jsdom cannot download; the export only needs these to exist.
    Object.assign(URL, { createObjectURL: () => 'blob:export', revokeObjectURL: () => {} })
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
  })
  afterEach(() => vi.restoreAllMocks())

  it('shows the build in the menu ⋯ next to comparing and printing', async () => {
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: 'Weitere Aktionen' }))
    const menu = within(await screen.findByRole('menu'))
    expect(menu.getByText('VAEBI-Editor · Entwicklungsstand')).toBeInTheDocument()
    expect(menu.getByRole('menuitem', { name: 'Versionen vergleichen…' })).toBeInTheDocument()
    expect(menu.getByRole('menuitem', { name: 'Drucken / PDF…' })).toBeInTheDocument()
  })

  it('remembers an export and tells what changed since, in sentences', async () => {
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: 'Export' }))
    expect(JSON.parse(localStorage.getItem('raci-editor/versions')!)).toHaveLength(1)

    await chooseCell(user, anchorCell('MK'), /^I\s*Information$/)
    await openMenuItem(user, 'Versionen vergleichen…')
    expect(screen.getByRole('heading', { level: 2, name: 'Versionen vergleichen' })).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Vorher' })).toHaveTextContent(/^Export vom/)
    expect(screen.getByRole('combobox', { name: 'Nachher' })).toHaveTextContent('Aktueller Stand')
    expect(screen.getByTestId('compare-summary')).toHaveTextContent('1 Unterschied · Aufgaben: 1 geändert')
    const card = within(screen.getByRole('article', { name: `1.1 ${TASK}` }))
    expect(card.getByText('Marketing wird jetzt informiert (vorher: berät)')).toBeInTheDocument()

    // The comparison can be printed.
    let printed = ''
    vi.spyOn(window, 'print').mockImplementation(() => {
      printed = document.querySelector('.print-root')?.textContent ?? ''
      window.dispatchEvent(new Event('afterprint'))
    })
    await user.click(screen.getByRole('button', { name: 'Drucken' }))
    await waitFor(() => expect(printed).toContain('Vergleich: Export vom'))
    expect(printed).toContain('Marketing wird jetzt informiert (vorher: berät)')

    // The export compared with itself.
    await user.click(screen.getByRole('combobox', { name: 'Nachher' }))
    await user.click(await screen.findByRole('option', { name: /^Export vom/ }))
    expect(screen.getByText('Keine Unterschiede – beide Stände sind inhaltlich gleich.')).toBeInTheDocument()
  })

  it('compares with a chosen file: new and deleted tasks and general changes', async () => {
    const { user } = setup()
    await openMenuItem(user, 'Versionen vergleichen…')
    expect(screen.getByText(/Wählen Sie bei „Vorher“ einen früheren Stand/)).toBeInTheDocument()

    // An older file: without 6.6, with a task deleted since, and another version number.
    const older = JSON.parse(SAMPLE_TEXT)
    older.version = '0.9'
    older.sections[5].tasks.pop()
    older.sections[0].tasks.push({ id: 'RACI-01-099', title: 'Alte Aufgabe', assignments: { GF: 'V', PL: 'A' }, status: 'Entwurf' })
    await user.upload(screen.getByTestId('compare-file-before'), new File([JSON.stringify(older)], 'alt.json'))
    expect(screen.getByRole('combobox', { name: 'Vorher' })).toHaveTextContent('Datei „alt.json“')
    expect(within(screen.getByRole('region', { name: 'Allgemein' })).getByText('Version: „0.9“ → „1.0“')).toBeInTheDocument()
    expect(screen.getByRole('article', { name: '6.6 Erfolg nach drei Monaten auswerten' })).toHaveTextContent('Neue Aufgabe.')
    expect(screen.getByRole('article', { name: '1.99 Alte Aufgabe' })).toHaveTextContent(
      'Aufgabe entfernt. Verantwortet: Geschäftsführung · Führt aus: Projektleitung',
    )

    // An invalid file is reported; the comparison stays.
    await user.upload(screen.getByTestId('compare-file-before'), new File(['{}'], 'kaputt.json'))
    expect(screen.getByText(/„kaputt.json“ ist keine gültige Matrix/)).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Vorher' })).toHaveTextContent('Datei „alt.json“')
  })

  it('prints the matrix and/or one block per task, always in the light theme', async () => {
    localStorage.setItem('raci-editor/ui/theme', 'dark') // dark mode chosen in the header
    const jobs: { text: string; theme?: string; tables: number }[] = []
    const print = vi.spyOn(window, 'print').mockImplementation(() => {
      const root = document.querySelector('.print-root')!
      jobs.push({ text: root.textContent ?? '', theme: document.documentElement.dataset.theme, tables: root.querySelectorAll('table').length })
      window.dispatchEvent(new Event('afterprint'))
    })
    const { user } = setup()
    expect(document.documentElement.dataset.theme).toBe('dark')
    await openMenuItem(user, 'Drucken / PDF…')
    let dialog = within(await screen.findByRole('dialog', { name: 'Drucken / als PDF speichern' }))
    expect(dialog.getByText(/Umfang: Alle Themenbereiche/)).toBeInTheDocument()
    await user.click(dialog.getByRole('switch', { name: 'Je Aufgabe, wie in Confluence (Hochformat)' }))
    await user.click(dialog.getByRole('button', { name: 'Drucken…' }))
    await waitFor(() => expect(print).toHaveBeenCalledTimes(1))
    expect(jobs[0]).toMatchObject({ theme: 'light', tables: 1 })
    expect(jobs[0]!.text).toContain(`1.1${TASK}`)
    expect(jobs[0]!.text).not.toContain('Entscheidet') // no blocks per task
    expect(document.querySelector('.print-root')).toBeNull()
    expect(document.documentElement.dataset.theme).toBe('dark')

    // Both parts: the matrix and one table per task.
    await openMenuItem(user, 'Drucken / PDF…')
    dialog = within(await screen.findByRole('dialog', { name: 'Drucken / als PDF speichern' }))
    await user.click(dialog.getByRole('switch', { name: 'Je Aufgabe, wie in Confluence (Hochformat)' }))
    await user.click(dialog.getByRole('button', { name: 'Drucken…' }))
    await waitFor(() => expect(print).toHaveBeenCalledTimes(2))
    expect(jobs[1]!.text).toContain('Entscheidet')
    expect(jobs[1]!.tables).toBeGreaterThan(TOTAL)

    // Nothing chosen: nothing to print.
    await openMenuItem(user, 'Drucken / PDF…')
    dialog = within(await screen.findByRole('dialog', { name: 'Drucken / als PDF speichern' }))
    await user.click(dialog.getByRole('switch', { name: 'Matrix als Tabelle (Querformat)' }))
    await user.click(dialog.getByRole('switch', { name: 'Je Aufgabe, wie in Confluence (Hochformat)' }))
    expect(dialog.getByRole('button', { name: 'Drucken…' })).toBeDisabled()
  })

  /**
   * Narrow screens: `matchMedia` answers `min-width` queries for the given width (setup.ts makes
   * everything match, i.e. the desktop).
   */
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
  const stackedRows = () => document.querySelectorAll('[data-stacked-task]')

  describe('on a phone', () => {
    let restore: () => void
    beforeEach(() => {
      restore = mockViewport(390)
    })
    afterEach(() => restore())

    it('shows the matrix as stacked rows with plain letters, the views as a bar at the bottom', () => {
      setup()
      expect(document.querySelector('table')).toBeNull()
      expect(stackedRows()).toHaveLength(TOTAL)
      // A cell shows its letters as text, the combination V + E as "V E".
      const cell = screen.getByRole('button', { name: anchorCell('GF') })
      expect(cell).toHaveTextContent(/^V$/)
      const decided = TASKS.find((task) => task.decisionAuthority === 'GF' && task.assignments.GF === 'V')!
      expect(screen.getByRole('button', { name: new RegExp(`^GF für „${decided.title}“`) })).toHaveTextContent(/^VE$/)
      const bar = within(screen.getByRole('navigation', { name: 'Ansicht' }))
      expect(bar.getByRole('button', { name: 'Aufgaben' })).toHaveAttribute('aria-current', 'page')
      expect(bar.getByRole('button', { name: 'Rollen' })).toBeInTheDocument()
      expect(bar.getByRole('button', { name: 'Dokumentation' })).toBeInTheDocument()
      // Neither the sidebar nor the desktop header are shown.
      expect(screen.queryByRole('complementary', { name: 'Navigation' })).toBeNull()
      expect(screen.queryByRole('button', { name: 'Import' })).toBeNull()
    })

    it('sets a cell from its menu in a stacked row', async () => {
      const { user } = setup()
      await chooseCell(user, anchorCell('MK'), /^A\s*Ausführung$/)
      expect(screen.getByRole('button', { name: anchorCell('MK') })).toHaveTextContent(/^A$/)
      expect(storedDocument().sections[0].tasks[0].assignments.MK).toBe('A')
    })

    it('adds a row with the floating button and opens its details for naming', async () => {
      const { user } = setup()
      const last = SAMPLE.sections.at(-1)!
      const highest = Math.max(...last.tasks.map((task) => Number(task.id.slice(-3))))
      const id = `${last.tasks[0]!.id.slice(0, -3)}${String(highest + 1).padStart(3, '0')}`
      await user.click(screen.getByRole('button', { name: 'Zeile hinzufügen' }))
      expect(stackedRows()).toHaveLength(TOTAL + 1)
      expect(storedDocument().sections.at(-1).tasks.at(-1)).toMatchObject({ id, title: 'Neue Aufgabe' })
      const details = within(await screen.findByRole('dialog', { name: 'Aufgabendetails' }))
      expect(details.getByRole('textbox', { name: 'Aufgabenbezeichnung' })).toHaveValue('Neue Aufgabe')
    })

    it('opens the details as a sheet from the row', async () => {
      const { user } = setup()
      await user.click(screen.getByRole('button', { name: `Details zu „${TASK}“` }))
      const details = within(await screen.findByRole('dialog', { name: 'Aufgabendetails' }))
      expect(details.getByRole('textbox', { name: 'Aufgabenbezeichnung' })).toHaveValue(TASK)
      expect(screen.queryByRole('complementary', { name: 'Aufgabendetails' })).toBeNull()
    })

    it('has Import, Export, the legend and the actions in the sheet ⋯, the legend not in the Themenbereiche', async () => {
      const { user } = setup()
      await user.click(screen.getByRole('button', { name: 'Weitere Aktionen' }))
      const menu = within(await screen.findByRole('dialog'))
      expect(menu.getByRole('button', { name: 'Import' })).toBeInTheDocument()
      expect(menu.getByRole('button', { name: 'Export' })).toBeInTheDocument()
      for (const label of ['Legende', 'Dokumenteinstellungen…', 'Nummern neu vergeben…', 'Versionen vergleichen…', 'Drucken / PDF…', 'Neue leere Matrix…']) {
        expect(menu.getByRole('button', { name: label })).toBeInTheDocument()
      }
      await user.click(menu.getByRole('button', { name: 'Legende' }))
      const legend = within(await screen.findByRole('region', { name: 'Legende' }))
      expect(legend.getByText('Ergebnisverantwortung')).toBeInTheDocument()
      expect(legend.getByText('Zuordnungsregeln:')).toBeInTheDocument()
      await user.keyboard('{Escape}')
      await waitFor(() => expect(screen.queryByRole('region', { name: 'Legende' })).toBeNull())

      await user.click(screen.getByRole('button', { name: 'Themenbereiche anzeigen' }))
      const sheet = within(await screen.findByRole('dialog', { name: 'Themenbereiche' }))
      expect(sheet.getByRole('button', { name: PLANNING })).toBeInTheDocument()
      expect(sheet.queryByRole('region', { name: 'Legende' })).toBeNull()
    })

    it('searches from the header and switches views with the bar', async () => {
      const { user } = setup()
      await user.click(screen.getByRole('button', { name: 'Suchen' }))
      const search = screen.getByRole('searchbox', { name: 'Aufgaben durchsuchen' })
      expect(search).toHaveFocus()
      await user.type(search, 'Barrierefreiheit')
      await waitFor(() => expect(stackedRows()).toHaveLength(2))
      await user.click(screen.getByRole('button', { name: 'Suche schließen' }))
      await waitFor(() => expect(stackedRows()).toHaveLength(TOTAL))

      await user.click(within(screen.getByRole('navigation', { name: 'Ansicht' })).getByRole('button', { name: 'Rollen' }))
      expect(screen.getByRole('heading', { level: 2, name: 'Rollen' })).toBeInTheDocument()
      expect(stackedRows()).toHaveLength(0)
    })
  })

  describe('on a tablet', () => {
    let restore: () => void
    beforeEach(() => {
      restore = mockViewport(1000)
    })
    afterEach(() => restore())

    it('shows a denser table (role names in the tooltip only), the sidebar as a rail and the legend in the menu ⋯', async () => {
      const { user } = setup()
      expect(rows()).toHaveLength(TOTAL)
      expect(screen.getByRole('columnheader', { name: 'Geschäftsführung (GF)' })).toBeInTheDocument()
      expect(screen.queryByText('Geschäftsführung')).toBeNull()
      // The rail: no search field, the sections as icon buttons; no legend anywhere.
      expect(screen.queryByRole('searchbox')).toBeNull()
      expect(screen.getByRole('button', { name: 'Seitenleiste ausklappen' })).toBeInTheDocument()
      expect(screen.queryByRole('region', { name: 'Legende' })).toBeNull()

      await user.click(screen.getByRole('button', { name: 'Weitere Aktionen' }))
      await user.click(await screen.findByRole('button', { name: 'Legende' }))
      const legend = within(await screen.findByRole('region', { name: 'Legende' }))
      expect(legend.getByText('Entscheidungsbefugnis')).toBeInTheDocument()
    })

    it('opens the details as a sheet, not next to the table', async () => {
      const { user } = setup()
      await user.click(row('RACI-01-001').getByRole('button', { name: `Details zu „${TASK}“` }))
      expect(await screen.findByRole('dialog', { name: 'Aufgabendetails' })).toBeInTheDocument()
      expect(screen.queryByRole('complementary', { name: 'Aufgabendetails' })).toBeNull()
    })
  })
})
