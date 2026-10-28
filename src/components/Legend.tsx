import type { ReactNode } from 'react'
import { PlainLetter, ResponsibilityBadge, ValueBadges } from './RaciCell'
import { ASSIGNMENT_RULES, COMBINATIONS, LETTER_TEXTS } from './raci-styles'

const em = 'font-semibold text-foreground/85'

interface LegendContentProps {
  /** Badges as in the table (sidebar) or plain colored letters as in the stacked rows (phone). */
  letters?: 'badges' | 'plain'
  /** The keyboard shortcuts of the table – not on touch screens. */
  keyboardHints?: boolean
  /** `sm` for the sidebar, `base` for a sheet. */
  size?: 'sm' | 'base'
}

/** The letters, the assignment rules and the combinations – shared by the sidebar and the sheet. */
export function LegendContent({ letters = 'badges', keyboardHints = false, size = 'sm' }: LegendContentProps) {
  const base = size === 'sm' ? 'text-xs' : 'text-sm'
  const small = size === 'sm' ? 'text-[11px]' : 'text-xs'
  const gap = size === 'sm' ? 'gap-2' : 'gap-2.5'
  const letter = (value: (typeof LETTER_TEXTS)[number]['letter']) =>
    letters === 'plain' ? <PlainLetter letter={value} className={size === 'base' ? 'text-[15px]' : undefined} /> : <ResponsibilityBadge letter={value} />
  return (
    <>
      <ul className={`flex flex-col ${gap} ${base}`}>
        {LETTER_TEXTS.map(({ letter: value, label, text }) => (
          <li key={value} className="flex items-start gap-2">
            <span className="flex w-5 shrink-0 justify-center pt-px">{letter(value)}</span>
            <span className="leading-tight">
              <span className="font-medium text-foreground/85">{label}</span>
              <span className={`block ${small} text-muted-foreground`}>{text}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className={`mt-3 border-t pt-2 ${small} leading-snug text-muted-foreground`}>
        <span className={em}>Zuordnungsregeln:</span>{' '}
        {/* The letters in the text are set in bold. */}
        {ASSIGNMENT_RULES.split(/\b([VAEBI])\b/).map((part, index) =>
          index % 2 === 1 ? (
            <b key={index} className={em}>
              {part}
            </b>
          ) : (
            part
          ),
        )}
      </p>
      <h3 className={`mt-3 border-t pt-2 ${small} font-medium tracking-wide text-muted-foreground uppercase`}>Kombinationen</h3>
      <ul className={`mt-1.5 flex flex-col ${gap} ${base}`}>
        {COMBINATIONS.map((combination) => (
          <li key={combination.letters.join('')} className="leading-tight">
            <span className="flex items-center gap-2">
              <span className="flex w-[4.25rem] shrink-0 gap-1">
                {letters === 'plain' ? (
                  combination.letters.map((value) => (
                    <PlainLetter key={value} letter={value} className={size === 'base' ? 'text-[15px]' : undefined} />
                  ))
                ) : (
                  <ValueBadges
                    value={combination.letters.filter((value) => value !== 'E').join('/')}
                    decision={combination.letters.includes('E')}
                  />
                )}
              </span>
              <span className={`${small} text-muted-foreground`}>{combination.text}</span>
            </span>
          </li>
        ))}
      </ul>
      {keyboardHints && (
        <p className={`mt-3 flex gap-1.5 border-t pt-2 ${small} leading-snug text-muted-foreground`}>
          <span>
            Mauszeiger auf eine Zelle (oder mit den Pfeiltasten hin) und <Kbd>V</Kbd> <Kbd>A</Kbd> <Kbd>B</Kbd>{' '}
            <Kbd>I</Kbd> drücken, <Kbd>V</Kbd>+<Kbd>A</Kbd> schnell nacheinander für V/A, <Kbd>-</Kbd> leert,{' '}
            <Kbd>E</Kbd> schaltet die Entscheidungsbefugnis um. <Kbd>Enter</Kbd> öffnet das Menü der Zelle, auf
            der Aufgabe die Details; <Kbd>F2</Kbd> benennt um.
          </span>
        </p>
      )}
    </>
  )
}

function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="rounded border bg-background px-1 font-sans text-[10px] font-semibold text-foreground/80">
      {children}
    </kbd>
  )
}
