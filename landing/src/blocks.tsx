import type { ComponentType, ReactNode } from 'react'
import { cn } from '@/lib/utils'
import type { L } from './i18n'
import { useLang } from './i18n'

export const CONTAINER = 'mx-auto w-full max-w-[1200px] px-4 sm:px-5'

/** A card as in the app: white (dark: raised grey), thin ring, rounded. */
export const CARD = 'rounded-xl bg-card shadow-xs ring-1 ring-border'

/** A screenshot in a plain browser window (title bar with three dots and the file name). */
export function BrowserFrame({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'overflow-hidden rounded-xl bg-card shadow-[0_20px_50px_-20px] shadow-slate-900/25 ring-1 ring-border dark:shadow-black/70',
        className,
      )}
    >
      <div aria-hidden className="flex h-7.5 items-center gap-1.5 border-b bg-muted px-3">
        <i className="size-2.25 rounded-full bg-muted-foreground/35" />
        <i className="size-2.25 rounded-full bg-muted-foreground/35" />
        <i className="size-2.25 rounded-full bg-muted-foreground/35" />
        <span className="mx-auto pr-10 font-mono text-[11.5px] text-muted-foreground">vaebi-editor.html</span>
      </div>
      {children}
    </div>
  )
}

/** A screenshot in a phone (dark bezel, rounded screen). */
export function PhoneFrame({ src, alt, className }: { src: string; alt: string; className?: string }) {
  return (
    <div
      className={cn(
        'rounded-[14px] bg-neutral-900 p-1.25 shadow-[0_20px_50px_-20px] ring-1 shadow-slate-900/25 ring-white/10 ring-inset sm:rounded-[22px] sm:p-1.75 dark:bg-neutral-700 dark:shadow-black/70',
        className,
      )}
    >
      <img src={src} alt={alt} width={780} height={1560} loading="lazy" className="block h-auto w-full rounded-[10px] sm:rounded-[16px]" />
    </div>
  )
}

/** Number as a small blue chip (like the Themenbereich number in the table), then the label. */
export function Kicker({ num, children }: { num: string; children: ReactNode }) {
  return (
    <p className="flex items-center gap-2.5 text-[13px] font-medium text-muted-foreground">
      <span className="rounded-[5px] bg-primary/10 px-1.75 py-0.5 font-mono text-xs font-semibold text-primary dark:text-blue-300">
        {num}
      </span>
      {children}
    </p>
  )
}

/** Kicker and heading on the left, the paragraph beside it (stacked on narrow screens). */
export function SectionHead({ id, num, label, title, body }: { id: string; num: string; label: L; title: L; body: L }) {
  const lang = useLang()
  return (
    <div className="grid items-end gap-x-12 gap-y-6 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <div>
        <Kicker num={num}>{label[lang]}</Kicker>
        <h2
          id={`${id}-title`}
          className="mt-3 text-[clamp(30px,3.6vw,44px)] leading-[1.08] font-bold tracking-[-0.03em] text-balance whitespace-pre-line"
        >
          {title[lang]}
        </h2>
      </div>
      <p className="text-[17px] text-pretty text-muted-foreground">{body[lang]}</p>
    </div>
  )
}

export interface Point {
  icon: ComponentType<{ className?: string }>
  title: L
  text: L | ReactNode
}

const isL = (text: Point['text']): text is L => typeof text === 'object' && text !== null && 'de' in text && 'en' in text

/** Points with an icon in a small tile, a bold title and a sentence. */
export function Points({ list, className }: { list: Point[]; className?: string }) {
  const lang = useLang()
  return (
    <ul className={cn('grid grid-cols-[repeat(auto-fit,minmax(230px,1fr))] gap-x-7 gap-y-3', className)}>
      {list.map(({ icon: Icon, title, text }) => (
        <li key={title.de} className="grid grid-cols-[32px_1fr] items-start gap-3">
          <span className="grid size-8 place-items-center rounded-lg bg-muted ring-1 ring-border ring-inset">
            <Icon className="size-4" />
          </span>
          <div>
            <h3 className="text-[15px] font-semibold">{title[lang]}</h3>
            <div className="mt-0.5 text-[14.5px] text-muted-foreground">{isL(text) ? text[lang] : text}</div>
          </div>
        </li>
      ))}
    </ul>
  )
}
