import { useLayoutEffect, useState } from 'react'
import {
  ArrowDownIcon,
  BracesIcon,
  CircleCheckIcon,
  DownloadIcon,
  FileCode2Icon,
  FileTextIcon,
  GitCompareArrowsIcon,
  HashIcon,
  InfoIcon,
  KeyboardIcon,
  MonitorIcon,
  MoonIcon,
  PrinterIcon,
  SaveIcon,
  SearchIcon,
  ShieldCheckIcon,
  SmartphoneIcon,
  SquareArrowDownIcon,
  SunIcon,
  TabletIcon,
  Undo2Icon,
} from 'lucide-react'
import aufgaben from '../../docs/screenshots/aufgaben.png'
import aufgabenDunkel from '../../docs/screenshots/aufgaben-dunkel.png'
import dokumentation from '../../docs/screenshots/dokumentation.png'
import rollen from '../../docs/screenshots/rollen.png'
import telefon from '../../docs/screenshots/telefon.png'
import sampleUrl from '../../beispiele/website-relaunch.json?url'
import { AppIcon } from '@/components/AppIcon'
import { ResponsibilityBadge } from '@/components/RaciCell'
import {
  ASSIGNMENT_RULES,
  COMBINATIONS,
  LETTER_STYLES,
  LETTER_TEXTS,
  SEGMENTED,
  SEGMENTED_ITEM,
} from '@/components/raci-styles'
import type { ResponsibilityLetter } from '@/components/raci-styles'
import { Button } from '@/components/ui/button'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import type { RaciTask } from '@/features/raci/raci.types'
import { useTheme } from '@/hooks/use-theme'
import { APP_NAME } from '@/lib/app-name'
import { cn } from '@/lib/utils'
import { BrowserFrame, CARD, CONTAINER, PhoneFrame, Points, SectionHead } from './blocks'
import { LangContext, initialLang, rememberLang, useLang } from './i18n'
import type { L, Lang } from './i18n'
import { Playground } from './Playground'
import { RolesCard } from './RolesCard'
import { PLAYGROUND_START, SAMPLE, SAMPLE_TASKS } from './sample'

export const GITHUB_URL = 'https://github.com/flndr/vaebi-editor'
export const RELEASES_URL = `${GITHUB_URL}/releases`
export const DOWNLOAD_URL = `${RELEASES_URL}/latest/download/vaebi-editor.html`

const TITLE: L = {
  de: `${APP_NAME} – Wer macht was? Endlich eindeutig.`,
  en: `${APP_NAME} – Who does what? Finally unambiguous.`,
}

/** English gloss under the German letter texts (the texts themselves stay as the business side wrote them). */
const LETTER_GLOSS: Record<ResponsibilityLetter, string> = {
  V: 'Accountable for the result',
  A: 'Carries out the task',
  E: 'Decides or approves – at most one role per task',
  B: 'Consulted',
  I: 'Kept informed',
}

/** The words behind the letters (the name of the editor) and an English hint. */
const WORDS: { letter: ResponsibilityLetter; rest: string; en: string }[] = [
  { letter: 'V', rest: 'erantwortung', en: 'accountability' },
  { letter: 'A', rest: 'usführung', en: 'execution' },
  { letter: 'E', rest: 'ntscheidung', en: 'decision' },
  { letter: 'B', rest: 'eratung', en: 'advice' },
  { letter: 'I', rest: 'nformation', en: 'information' },
]

/** Larger badge for the letter cards and the hero word: same colours as in the table. */
function BigLetter({ letter, className }: { letter: ResponsibilityLetter; className?: string }) {
  return <span className={cn('grid place-items-center font-bold', LETTER_STYLES[letter], className)}>{letter}</span>
}

const NAV: { href: string; label: L }[] = [
  { href: '#kuerzel', label: { de: 'Kürzel', en: 'Letters' } },
  { href: '#ausprobieren', label: { de: 'Ausprobieren', en: 'Try it' } },
  { href: '#rollen', label: { de: 'Rollen', en: 'Roles' } },
  { href: '#datenschutz', label: { de: 'Datenschutz', en: 'Privacy' } },
  { href: '#loslegen', label: { de: 'Loslegen', en: 'Get started' } },
]

function TopBar({ lang, onLang }: { lang: Lang; onLang: (lang: Lang) => void }) {
  const { effective, toggle } = useTheme()
  return (
    <header className="sticky top-0 z-20 border-b bg-background/85 backdrop-blur-md backdrop-saturate-150">
      <div className={cn(CONTAINER, 'flex h-15 items-center gap-4')}>
        <a href="#top" className="flex items-center gap-2.5 font-semibold tracking-tight whitespace-nowrap" aria-label={APP_NAME}>
          <AppIcon className="size-7" />
          <span className="max-[374px]:sr-only">{APP_NAME}</span>
        </a>
        <nav aria-label={lang === 'de' ? 'Seite' : 'Page'} className="ml-3 hidden gap-0.5 min-[961px]:flex">
          {NAV.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="rounded-md px-2.5 py-1.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              {item.label[lang]}
            </a>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <ToggleGroup
            type="single"
            size="sm"
            spacing={0}
            className={SEGMENTED}
            value={lang}
            onValueChange={(value) => value && onLang(value as Lang)}
            aria-label={lang === 'de' ? 'Sprache' : 'Language'}
          >
            <ToggleGroupItem value="de" lang="de" aria-label="Deutsch" className={cn(SEGMENTED_ITEM, '!px-2.25')}>
              DE
            </ToggleGroupItem>
            <ToggleGroupItem value="en" lang="en" aria-label="English" className={cn(SEGMENTED_ITEM, '!px-2.25')}>
              EN
            </ToggleGroupItem>
          </ToggleGroup>
          <ToggleGroup
            type="single"
            size="sm"
            spacing={0}
            className={SEGMENTED}
            value={effective}
            onValueChange={(value) => value && value !== effective && toggle()}
            aria-label={lang === 'de' ? 'Darstellung' : 'Appearance'}
          >
            <ToggleGroupItem value="light" aria-label={lang === 'de' ? 'Hell' : 'Light'} className={cn(SEGMENTED_ITEM, '!px-2.25')}>
              <SunIcon aria-hidden />
            </ToggleGroupItem>
            <ToggleGroupItem value="dark" aria-label={lang === 'de' ? 'Dunkel' : 'Dark'} className={cn(SEGMENTED_ITEM, '!px-2.25')}>
              <MoonIcon aria-hidden />
            </ToggleGroupItem>
          </ToggleGroup>
        </div>
      </div>
    </header>
  )
}

/** The editor in light or dark, matching `theme`. */
function AppShot({ theme, alt }: { theme: 'light' | 'dark'; alt: L }) {
  const lang = useLang()
  return (
    <img
      src={theme === 'dark' ? aufgabenDunkel : aufgaben}
      width={3200}
      height={1840}
      alt={alt[lang]}
      className="block h-auto w-full"
    />
  )
}

function Hero({ lang }: { lang: Lang }) {
  const { effective } = useTheme()
  return (
    <section id="top" aria-labelledby="hero-title" className="pt-10 pb-6 md:pt-16">
      <div className={CONTAINER}>
        <div className="grid items-center gap-9 md:grid-cols-[minmax(0,1fr)_auto] md:gap-12">
          <div>
            <p className="inline-flex items-center gap-2 text-[13px] font-medium text-muted-foreground">
              <span aria-hidden className="size-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
              {lang === 'de' ? 'Verantwortungsmatrizen im Browser' : 'Responsibility matrices in the browser'}
            </p>
            <h1 id="hero-title" className="mt-4 text-[clamp(40px,6.2vw,72px)] leading-[1.02] font-bold tracking-[-0.035em] text-balance">
              {lang === 'de' ? 'Wer macht was?' : 'Who does what?'}
              <br />
              <span className="text-muted-foreground">{lang === 'de' ? 'Endlich eindeutig.' : 'Finally unambiguous.'}</span>
            </h1>
            <p className="mt-5.5 max-w-160 text-[clamp(17px,1.6vw,19px)] leading-relaxed text-pretty text-muted-foreground">
              {lang === 'de' ? (
                <>
                  <strong className="font-semibold text-foreground">VAEBI</strong> ist das deutsche Gegenstück zur RACI-Matrix: wer
                  verantwortet, wer führt aus, wer entscheidet, wer berät, wer wird informiert. Der Editor ist{' '}
                  <strong className="font-semibold text-foreground">eine einzige HTML-Datei</strong> – kein Server, keine Installation,
                  keine Cloud.
                </>
              ) : (
                <>
                  <strong className="font-semibold text-foreground">VAEBI</strong> is the German counterpart of the RACI matrix: who is
                  accountable, who carries it out, who decides, who advises, who is kept informed. The editor is{' '}
                  <strong className="font-semibold text-foreground">one single HTML file</strong> – no server, no installation, no cloud.
                </>
              )}
            </p>
            <div className="mt-7.5 flex flex-wrap gap-2.5">
              <Button asChild size="lg" className="h-11 px-5 text-[15px] max-[420px]:w-full">
                <a href={DOWNLOAD_URL}>
                  <DownloadIcon aria-hidden />
                  {lang === 'de' ? 'vaebi-editor.html herunterladen' : 'Download vaebi-editor.html'}
                </a>
              </Button>
              <Button asChild variant="outline" size="lg" className="h-11 px-5 text-[15px] max-[420px]:w-full">
                <a href="#ausprobieren">
                  <ArrowDownIcon aria-hidden />
                  {lang === 'de' ? 'Gleich hier ausprobieren' : 'Try it right here'}
                </a>
              </Button>
            </div>
            <p className="mt-4 text-[13px] text-muted-foreground">
              {lang === 'de' ? 'Chrome, Edge, Firefox, Safari · läuft auch offline · ' : 'Chrome, Edge, Firefox, Safari · works offline too · '}
              <a href={RELEASES_URL} className="underline underline-offset-3 hover:text-foreground">
                {lang === 'de' ? 'Alle Versionen' : 'All releases'}
              </a>
            </p>
          </div>
          <ul aria-label={lang === 'de' ? 'Die fünf Kürzel' : 'The five letters'} className="grid gap-1.5 md:gap-2.5">
            {WORDS.map(({ letter, rest, en }) => (
              <li key={letter} className="grid grid-cols-[36px_auto] items-center gap-3 md:grid-cols-[56px_auto] md:gap-4">
                <BigLetter
                  letter={letter}
                  className={cn('size-9 rounded-lg text-lg md:size-14 md:rounded-xl md:text-[28px]', (letter === 'V' || letter === 'A' || letter === 'E') && 'ring-[1.5px]')}
                />
                <span lang="de" className="text-base font-medium tracking-tight md:text-xl">
                  <b className="font-bold">{letter}</b>
                  {rest}
                  {lang === 'en' && <small lang="en" className="block text-[12.5px] font-normal text-muted-foreground">{en}</small>}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative mt-10 pb-7 md:mt-14 md:pb-10">
          <BrowserFrame className="w-[88%] md:w-[86%]">
            <AppShot
              theme={effective}
              alt={{
                de: 'Der VAEBI-Editor: Aufgaben mit festen Nummern, Rollen als Spalten mit den Kürzeln V, A, E, B, I und der Detailbereich einer Aufgabe',
                en: 'VAEBI-Editor: tasks with fixed numbers, roles as columns with the letters V, A, E, B, I and a task’s details',
              }}
            />
          </BrowserFrame>
          <PhoneFrame
            src={telefon}
            alt={lang === 'de' ? 'Matrix auf dem Telefon: je Aufgabe ein Block mit einer Zelle je Rolle' : 'The matrix on a phone: one block per task with one cell per role'}
            className="absolute right-0 bottom-0 w-[30%] max-w-62.5 md:w-[22%]"
          />
        </div>
        <p className="mt-4.5 flex items-start gap-2 text-[13px] text-muted-foreground">
          <InfoIcon aria-hidden className="mt-0.5 size-3.75 shrink-0" />
          {lang === 'de'
            ? `Alle Bildschirmfotos und Daten auf dieser Seite zeigen das erfundene Beispiel „${SAMPLE.title}“.`
            : `All screenshots and data on this page show the invented sample “${SAMPLE.title}”.`}
        </p>
      </div>
    </section>
  )
}

function LettersSection({ lang, tasks, onTasks }: { lang: Lang; tasks: readonly RaciTask[]; onTasks: (tasks: RaciTask[]) => void }) {
  return (
    <section id="kuerzel" aria-labelledby="kuerzel-title" className="scroll-mt-16 pt-18 md:pt-24">
      <div className={CONTAINER}>
        <SectionHead
          id="kuerzel"
          num="01"
          label={{ de: 'Die Kürzel', en: 'The letters' }}
          title={{ de: 'Fünf Buchstaben. Eine Antwort je Aufgabe.', en: 'Five letters. One answer per task.' }}
          body={{
            de: 'Rollen als Spalten, Aufgaben als Zeilen, in jeder Zelle ein Kürzel. Die Texte sind vom Fachbereich vorgegeben – so stehen sie auch in der Legende, im Druck und auf der Confluence-Seite.',
            en: 'Roles as columns, tasks as rows, a letter in each cell. The wording below is fixed by the business side and stays German – exactly as in the legend, in print and on the Confluence page.',
          }}
        />
        <ul className="mt-10 grid grid-cols-1 gap-3 min-[421px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
          {LETTER_TEXTS.map(({ letter, label, text }) => (
            <li key={letter} className={cn(CARD, 'flex flex-col gap-2.5 p-4.5')}>
              <BigLetter letter={letter} className="size-7 self-start rounded-md text-[15px]" />
              <h3 lang="de" className="text-[15px] font-semibold">
                {label}
              </h3>
              <p lang="de" className="text-sm text-muted-foreground">
                {text}
              </p>
              {lang === 'en' && <p className="text-[12.5px] text-muted-foreground italic">{LETTER_GLOSS[letter]}</p>}
            </li>
          ))}
        </ul>
        <div className={cn(CARD, 'mt-3 grid items-center gap-x-8 gap-y-4 px-5 py-4.5 md:grid-cols-2')}>
          <div>
            <p className="mb-1 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              {lang === 'de' ? 'Zuordnungsregeln' : 'Assignment rules'}
            </p>
            <p lang="de" className="text-[14.5px]">
              {ASSIGNMENT_RULES}
            </p>
            {lang === 'en' && (
              <p className="mt-1 text-[13px] text-muted-foreground italic">
                Exactly one role with V and at least one with A per task; they may coincide. E is given for explicitly named decisions
                or approvals; B and I as needed.
              </p>
            )}
          </div>
          <div>
            <p className="mb-1 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              {lang === 'de' ? 'Kombinationen' : 'Combinations'}
            </p>
            <ul className="flex flex-wrap gap-2">
              {COMBINATIONS.map((combination) => (
                <li
                  key={combination.title}
                  title={combination.text}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-muted py-1 pr-2 pl-1.25 text-[13px]"
                >
                  <span className="inline-flex gap-0.75">
                    {combination.letters.map((letter) => (
                      <ResponsibilityBadge key={letter} letter={letter} />
                    ))}
                  </span>
                  <span lang="de">{combination.title}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <Playground tasks={tasks} onChange={onTasks} />
      </div>
    </section>
  )
}

function MatrixSection({ lang }: { lang: Lang }) {
  const { effective } = useTheme()
  return (
    <section id="matrix" aria-labelledby="matrix-title" className="pt-18 md:pt-24">
      <div className={CONTAINER}>
        <SectionHead
          id="matrix"
          num="02"
          label={{ de: 'Matrix bearbeiten', en: 'Editing the matrix' }}
          title={{ de: 'Schnell wie eine Tabelle. Ruhig wie ein Dokument.', en: 'Fast like a spreadsheet. Calm like a document.' }}
          body={{
            de: 'Zellen per Klick, Kürzeltaste oder komplett mit der Tastatur. Lücken sind sofort sichtbar, die Nummern bleiben, wo sie sind.',
            en: 'Cells by click, letter key or entirely with the keyboard. Gaps show at once, and numbers stay where they are.',
          }}
        />
        <div className="mt-10 grid items-start gap-8 min-[901px]:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
          <BrowserFrame>
            <div className="relative aspect-[2/1] overflow-hidden">
              <img
                src={effective === 'dark' ? aufgabenDunkel : aufgaben}
                width={3200}
                height={1840}
                loading="lazy"
                alt={
                  lang === 'de'
                    ? 'Ausschnitt der Aufgabentabelle: Themenbereich 1 mit den ersten Aufgaben, Status-Chips und Kürzeln je Rolle'
                    : 'Detail of the task table: section 1 with its first tasks, status chips and letters per role'
                }
                className="absolute top-[-22%] left-[-33%] w-[175%] max-w-none"
              />
            </div>
          </BrowserFrame>
          <Points
            className="!grid-cols-1"
            list={[
              {
                icon: KeyboardIcon,
                title: { de: 'Mit der Tastatur', en: 'Keyboard first' },
                text: {
                  de: 'Die Tabelle ist eine Station der Tab-Reihenfolge; Pfeiltasten führen von Zelle zu Zelle, V und A schnell nacheinander ergibt V/A.',
                  en: 'The table is a single tab stop; arrow keys move between cells, V and A in quick succession give V/A.',
                },
              },
              {
                icon: CircleCheckIcon,
                title: { de: 'Prüfen', en: 'Checks' },
                text: {
                  de: 'Jede Aufgabe braucht genau ein V und mindestens ein A. Warnungen blockieren weder Bearbeitung noch Export.',
                  en: 'Every task needs exactly one V and at least one A. Warnings never block editing or export.',
                },
              },
              {
                icon: HashIcon,
                title: { de: 'Feste Nummern', en: 'Fixed numbers' },
                text: {
                  de: 'Jede Aufgabe hat eine Nummer wie 1.2, die beim Sortieren und Verschieben bleibt – auf Wunsch neu vergeben.',
                  en: 'Each task has a number like 1.2 that survives sorting and moving – renumber on demand.',
                },
              },
              {
                icon: SearchIcon,
                title: { de: 'Filtern und suchen', en: 'Filter and search' },
                text: {
                  de: 'Nach Status, Verantwortung, Entscheidung, Volltext oder Nummer.',
                  en: 'By status, accountability, decision, full text or number.',
                },
              },
              {
                icon: Undo2Icon,
                title: { de: 'Rückgängig', en: 'Undo' },
                text: {
                  de: 'Löschen, Nummern neu vergeben, Themenbereiche entfernen – mit „Rückgängig“.',
                  en: 'Deleting, renumbering, removing sections – all with “Rückgängig” (undo).',
                },
              },
            ]}
          />
        </div>
      </div>
    </section>
  )
}

function RolesSection({ tasks }: { tasks: readonly RaciTask[] }) {
  return (
    <section id="rollen" aria-labelledby="rollen-title" className="scroll-mt-16 pt-18 md:pt-24">
      <div className={CONTAINER}>
        <SectionHead
          id="rollen"
          num="03"
          label={{ de: 'Rollen im Blick', en: 'Roles at a glance' }}
          title={{ de: 'Wer trägt wie viel?', en: 'Who carries how much?' }}
          body={{
            de: 'Die Rollenübersicht zählt die Kürzel je Rolle und zeigt die Verteilung als Balken – jede Aufgabe einmal, nach dem stärksten Kürzel der Rolle. Dazu eine eigene Seite je Rolle mit ihren Aufgaben.',
            en: 'The roles view counts each role’s letters and shows the distribution as a bar – each task once, by the role’s strongest letter. Plus a page per role listing its tasks.',
          }}
        />
        <RolesCard tasks={tasks} />
      </div>
    </section>
  )
}

function ShareSection({ lang }: { lang: Lang }) {
  return (
    <section id="dokumentieren" aria-labelledby="doku-title" className="pt-18 md:pt-24">
      <div className={CONTAINER}>
        <SectionHead
          id="doku"
          num="04"
          label={{ de: 'Vergleichen, drucken, dokumentieren', en: 'Compare, print, document' }}
          title={{ de: 'Aus der Matrix wird ein Dokument.', en: 'The matrix becomes a document.' }}
          body={{
            de: 'Versionen vergleichen in Sätzen, die jeder versteht. Drucken als PDF. Und eine fertige Confluence-Seite – als Vorschau und als Wiki-Markup zum Kopieren.',
            en: 'Compare versions in sentences anyone understands. Print to PDF. And a ready-made Confluence page – as preview and as wiki markup to copy.',
          }}
        />
        <Points
          className="mt-8"
          list={[
            {
              icon: GitCompareArrowsIcon,
              title: { de: 'Versionen vergleichen', en: 'Compare versions' },
              text: {
                de: 'Was hat sich seit dem letzten Export geändert? Ein Satz je Änderung – oben in „Ausprobieren“ live zu sehen.',
                en: 'What changed since the last export? One sentence per change – live in “Try it” above.',
              },
            },
            {
              icon: PrinterIcon,
              title: { de: 'Drucken / PDF', en: 'Print / PDF' },
              text: {
                de: 'Die Matrix im Querformat und/oder je Aufgabe ein Block, farbig. Gedruckt wird immer hell.',
                en: 'The matrix in landscape and/or one block per task, in colour. Always printed light.',
              },
            },
            {
              icon: FileTextIcon,
              title: { de: 'Für Confluence dokumentieren', en: 'Document for Confluence' },
              text: {
                de: 'Je Aufgabe „Entscheidet · Verantwortet · Führt aus · Berät · Wird informiert“, wahlweise mit Matrix und „Aufgaben je Rolle“.',
                en: 'Per task “Entscheidet · Verantwortet · Führt aus · Berät · Wird informiert”, optionally with the matrix and “Aufgaben je Rolle”.',
              },
            },
          ]}
        />
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {[
            {
              src: dokumentation,
              alt: { de: 'Dokumentation als Confluence-Seite in der Vorschau', en: 'Documentation as a Confluence page in the preview' },
              caption: { de: 'Dokumentation: Confluence-Seite in der Vorschau', en: 'Documentation: Confluence page preview' },
            },
            {
              src: rollen,
              alt: {
                de: 'Rollenübersicht mit Kürzeln je Rolle, Verteilung und Kürzeln je Themenbereich',
                en: 'Roles overview with letters per role, distribution and letters per section',
              },
              caption: { de: 'Rollen: Verteilung und Kürzel je Themenbereich', en: 'Roles: distribution and letters per section' },
            },
          ].map((shot) => (
            <figure key={shot.src}>
              <BrowserFrame>
                <img src={shot.src} width={3200} height={1840} loading="lazy" alt={shot.alt[lang]} className="block h-auto w-full" />
              </BrowserFrame>
              <figcaption className="mt-2.5 text-center text-[13px] text-muted-foreground">{shot.caption[lang]}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  )
}

function DevicesBand({ lang }: { lang: Lang }) {
  const { effective } = useTheme()
  // The band's own choice; switching the page's theme starts it over.
  const [choice, setChoice] = useState<{ shot: 'light' | 'dark'; page: 'light' | 'dark' } | null>(null)
  const shot = choice && choice.page === effective ? choice.shot : effective
  return (
    <div id="ueberall" className="mt-18 border-y bg-muted/40 py-16 md:mt-24 md:py-22 dark:bg-card/60">
      <section aria-labelledby="ueberall-title" className={CONTAINER}>
        <SectionHead
          id="ueberall"
          num="05"
          label={{ de: 'Überall', en: 'Everywhere' }}
          title={{ de: 'Am Schreibtisch,\nauf dem Tablet,\nauf dem Telefon.', en: 'At the desk,\non the tablet,\non the phone.' }}
          body={{
            de: 'Dieselbe Matrix in drei Layouts, hell und dunkel. Gehostet lässt sich der Editor als App installieren und läuft dann auch offline.',
            en: 'The same matrix in three layouts, light and dark. Hosted, the editor installs as an app and then works offline too.',
          }}
        />
        <Points
          className="mt-8"
          list={[
            {
              icon: MonitorIcon,
              title: { de: 'Schreibtisch', en: 'Desktop' },
              text: { de: 'Ab 1280 px die volle Tabelle mit Seitenleiste und Detailbereich.', en: 'From 1280 px the full table with sidebar and details.' },
            },
            {
              icon: TabletIcon,
              title: { de: 'Tablet', en: 'Tablet' },
              text: {
                de: 'Die dichtere Tabelle; Details, Menü und Legende kommen von rechts.',
                en: 'The denser table; details, menu and legend slide in from the right.',
              },
            },
            {
              icon: SmartphoneIcon,
              title: { de: 'Telefon', en: 'Phone' },
              text: { de: 'Unter 768 px je Aufgabe ein Block mit einer Zelle je Rolle.', en: 'Below 768 px one block per task with one cell per role.' },
            },
            {
              icon: SquareArrowDownIcon,
              title: { de: 'Als App', en: 'As an app' },
              text: {
                de: '„Zum Startbildschirm hinzufügen“ bzw. „App installieren“ – mit eigenem Symbol, auch ohne Netz.',
                en: '“Add to Home Screen” or “Install app” – own icon, works without network.',
              },
            },
          ]}
        />
        <div className="mt-9 flex justify-center">
          <ToggleGroup
            type="single"
            size="sm"
            spacing={0}
            className={SEGMENTED}
            value={shot}
            onValueChange={(value) => value && setChoice({ shot: value as 'light' | 'dark', page: effective })}
            aria-label={lang === 'de' ? 'Bildschirmfoto' : 'Screenshot'}
          >
            <ToggleGroupItem value="light" className={SEGMENTED_ITEM}>
              <SunIcon aria-hidden />
              {lang === 'de' ? 'Hell' : 'Light'}
            </ToggleGroupItem>
            <ToggleGroupItem value="dark" className={SEGMENTED_ITEM}>
              <MoonIcon aria-hidden />
              {lang === 'de' ? 'Dunkel' : 'Dark'}
            </ToggleGroupItem>
          </ToggleGroup>
        </div>
        <div className="relative mt-10 pb-8">
          <BrowserFrame className="w-[88%] md:w-[84%]">
            <AppShot theme={shot} alt={{ de: `VAEBI-Editor im ${shot === 'dark' ? 'dunklen' : 'hellen'} Modus`, en: `VAEBI-Editor in ${shot} mode` }} />
          </BrowserFrame>
          <PhoneFrame
            src={telefon}
            alt={lang === 'de' ? 'Matrix auf dem Telefon: je Aufgabe ein Block mit einer Zelle je Rolle' : 'The matrix on a phone: one block per task with one cell per role'}
            className="absolute right-0 bottom-0 w-[30%] max-w-57.5 md:right-[2%] md:w-[20%]"
          />
        </div>
      </section>
    </div>
  )
}

function PrivacySection({ lang }: { lang: Lang }) {
  const items = [
    {
      icon: FileCode2Icon,
      title: { de: 'Eine Datei', en: 'One file' },
      text: {
        de: 'Doppelklick genügt – kein Server, keine Installation, keine Internetverbindung nötig.',
        en: 'A double-click is enough – no server, no installation, no internet connection needed.',
      },
    },
    {
      icon: SaveIcon,
      title: { de: 'Speichert im Browser', en: 'Saves in the browser' },
      text: {
        de: 'Jede Änderung wird automatisch im Browser gespeichert – je Browser und Gerät. Zur dauerhaften Sicherung: JSON-Export.',
        en: 'Every change is saved automatically in the browser – per browser and device. For lasting backups: JSON export.',
      },
    },
    {
      icon: BracesIcon,
      title: { de: 'Offenes JSON', en: 'Open JSON' },
      text: {
        de: 'Ein dokumentiertes Format. Unbekannte Felder bleiben erhalten; ein Export ohne Änderungen ist byte-identisch zur importierten Datei.',
        en: 'A documented format. Unknown fields are kept; an export without changes is byte-identical to the imported file.',
      },
    },
    {
      icon: ShieldCheckIcon,
      title: { de: 'Geprüfte Releases', en: 'Checked releases' },
      text: {
        de: 'Jedes Release durchläuft Typprüfung, Lint, Tests und eine Sicherheitsprüfung mit Semgrep; die Berichte hängen am Release.',
        en: 'Every release passes type checks, lint, tests and a Semgrep security scan; the reports are attached to the release.',
      },
    },
  ]
  return (
    <section id="datenschutz" aria-labelledby="ds-title" className="scroll-mt-16 pt-18 md:pt-24">
      <div className={CONTAINER}>
        <SectionHead
          id="ds"
          num="06"
          label={{ de: 'Privat und offline', en: 'Private and offline' }}
          title={{ de: 'Ihre Matrix bleibt bei Ihnen.', en: 'Your matrix stays with you.' }}
          body={{
            de: 'Kein Konto, kein Server, keine Cloud. Austausch und Sicherung laufen über eine JSON-Datei, die Sie selbst weitergeben.',
            en: 'No account, no server, no cloud. Exchange and backup go through a JSON file that you pass on yourself.',
          }}
        />
        <ul className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {items.map(({ icon: Icon, title, text }) => (
            <li key={title.de} className={cn(CARD, 'p-5')}>
              <span className="grid size-9 place-items-center rounded-[9px] bg-muted ring-1 ring-border ring-inset">
                <Icon aria-hidden className="size-4.5" />
              </span>
              <h3 className="mt-3.5 text-[15px] font-semibold">{title[lang]}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{text[lang]}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function StartSection({ lang }: { lang: Lang }) {
  const steps = [
    {
      title: { de: 'Herunterladen', en: 'Download' },
      text: { de: 'Unter Releases die Datei vaebi-editor.html herunterladen.', en: 'Download vaebi-editor.html from the releases.' },
    },
    {
      title: { de: 'Doppelklick', en: 'Double-click' },
      text: { de: 'Sie öffnet sich im Browser (Chrome, Edge, Firefox, Safari …).', en: 'It opens in your browser (Chrome, Edge, Firefox, Safari …).' },
    },
    {
      title: { de: 'Matrix anlegen', en: 'Build your matrix' },
      text: {
        de: 'Eine vorhandene Matrix über Import laden oder mit „Neuer Themenbereich“ und „Rolle hinzufügen“ eine neue beginnen.',
        en: 'Load an existing matrix via Import, or start one with “Neuer Themenbereich” and “Rolle hinzufügen”.',
      },
    },
  ]
  return (
    <section id="loslegen" aria-labelledby="go-title" className="scroll-mt-16 pt-18 md:pt-24">
      <div className={CONTAINER}>
        <SectionHead
          id="go"
          num="07"
          label={{ de: 'Loslegen', en: 'Get started' }}
          title={{ de: 'In drei Schritten zur eigenen Matrix.', en: 'Your own matrix in three steps.' }}
          body={{
            de: `Zum Ausprobieren gibt es das erfundene Beispiel „Website-Relaunch“: ${SAMPLE.roles.length} Rollen, ${SAMPLE.sections.length} Themenbereiche, ${SAMPLE_TASKS.length} Aufgaben – einfach über Import laden.`,
            en: `To try it out there is the invented sample “Website-Relaunch”: ${SAMPLE.roles.length} roles, ${SAMPLE.sections.length} sections, ${SAMPLE_TASKS.length} tasks – just load it via Import.`,
          }}
        />
        <ol className="mt-10 grid gap-3 md:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step.title.de} className={cn(CARD, 'p-5')}>
              <span className="grid size-7 place-items-center rounded-full bg-foreground text-[13px] font-semibold text-background">
                {index + 1}
              </span>
              <h3 className="mt-3.5 text-[15px] font-semibold">{step.title[lang]}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{step.text[lang]}</p>
            </li>
          ))}
        </ol>
        <div className="mt-7 flex flex-wrap items-center gap-2.5">
          <Button asChild size="lg" className="h-11 px-5 text-[15px] max-[420px]:w-full">
            <a href={DOWNLOAD_URL}>
              <DownloadIcon aria-hidden />
              {lang === 'de' ? 'vaebi-editor.html herunterladen' : 'Download vaebi-editor.html'}
            </a>
          </Button>
          <Button asChild variant="outline" size="lg" className="h-11 px-5 text-[15px] max-[420px]:w-full">
            <a href={sampleUrl} download="website-relaunch.json">
              <BracesIcon aria-hidden />
              {lang === 'de' ? 'Beispiel „Website-Relaunch“' : 'Sample “Website-Relaunch”'}
            </a>
          </Button>
          <Button asChild variant="ghost" className="text-muted-foreground">
            <a href={RELEASES_URL}>{lang === 'de' ? 'Alle Versionen' : 'All releases'}</a>
          </Button>
        </div>
      </div>
    </section>
  )
}

function Footer({ lang }: { lang: Lang }) {
  return (
    <footer className="mt-28 border-t pt-9 pb-12 text-sm text-muted-foreground">
      <div className={cn(CONTAINER, 'flex flex-wrap items-center justify-between gap-x-8 gap-y-4')}>
        <div>
          <a href="#top" className="flex items-center gap-2.5 font-semibold text-foreground">
            <AppIcon className="size-7" />
            {APP_NAME}
          </a>
          <p className="mt-1">
            Verantwortung · Ausführung · Entscheidung · Beratung · Information. {lang === 'de' ? 'Gesetzt in Inter.' : 'Set in Inter.'}
          </p>
        </div>
        <nav aria-label="Links" className="flex flex-wrap gap-x-5 gap-y-1">
          <a href={GITHUB_URL} className="hover:text-foreground hover:underline">
            {lang === 'de' ? 'Quellcode auf GitHub' : 'Source on GitHub'}
          </a>
          <a href={RELEASES_URL} className="hover:text-foreground hover:underline">
            Releases
          </a>
          <a href="#top" className="hover:text-foreground hover:underline">
            {lang === 'de' ? 'Nach oben' : 'Back to top'}
          </a>
        </nav>
      </div>
    </footer>
  )
}

/** The landing page of the VAEBI-Editor (variant F1 „Ruhig wie die App“). */
export function Landing() {
  const [lang, setLang] = useState<Lang>(initialLang)
  const [tasks, setTasks] = useState<RaciTask[]>(() => [...PLAYGROUND_START])

  useLayoutEffect(() => {
    document.documentElement.lang = lang
    document.title = TITLE[lang]
  }, [lang])

  const chooseLang = (next: Lang) => {
    rememberLang(next)
    setLang(next)
  }

  return (
    <LangContext.Provider value={lang}>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-30 focus:rounded-md focus:bg-background focus:px-3 focus:py-2">
        {lang === 'de' ? 'Zum Inhalt' : 'Skip to content'}
      </a>
      <TopBar lang={lang} onLang={chooseLang} />
      <main id="main">
        <Hero lang={lang} />
        <LettersSection lang={lang} tasks={tasks} onTasks={setTasks} />
        <MatrixSection lang={lang} />
        <RolesSection tasks={tasks} />
        <ShareSection lang={lang} />
        <DevicesBand lang={lang} />
        <PrivacySection lang={lang} />
        <StartSection lang={lang} />
      </main>
      <Footer lang={lang} />
    </LangContext.Provider>
  )
}
