import { APP_ICON_FILLS } from './raci-styles'
import type { ResponsibilityLetter } from './raci-styles'

// The five parts of the "V" (the favicon src/assets/app-icon.svg has the same shapes): V and A as
// the arms, I and B inside them, E as the tip. The right half mirrors the left one.
const ARM = 'M155 211H367Q388 211 400 234L586 571Q594 592 576 585L264 463Q246 457 237 441L132 253Q120 232 137 217Q145 211 155 211Z'
const INNER = 'M275 479L577 609Q590 615 597 630L617 659Q626 677 608 693L475 808Q455 826 444 806L264 501Q251 477 268 477Q271 477 275 479Z'
const TIP = 'M627 701Q636 701 645 710L783 830Q796 843 786 859L650 1062Q627 1094 604 1062L468 859Q458 843 471 830L609 710Q618 701 627 701Z'
const MIRROR = 'translate(1254 0) scale(-1 1)'

const PARTS: { letter: ResponsibilityLetter; d: string; transform?: string }[] = [
  { letter: 'V', d: ARM },
  { letter: 'A', d: ARM, transform: MIRROR },
  { letter: 'I', d: INNER },
  { letter: 'B', d: INNER, transform: MIRROR },
  { letter: 'E', d: TIP },
]

/** The app icon in the header; unlike the favicon it follows the app's light/dark switch. */
export function AppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="96 116 1062 1062" className={className} aria-hidden>
      {PARTS.map(({ letter, d, transform }) => (
        <path key={letter} d={d} transform={transform} className={APP_ICON_FILLS[letter]} />
      ))}
    </svg>
  )
}
