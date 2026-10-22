import { FolderIcon } from 'lucide-react'
import { createElement } from 'react'
import { SECTION_ICONS } from './section-icons'

const BY_NAME = new Map(SECTION_ICONS.map((entry) => [entry.name, entry.Icon]))

/** Icon of a Themenbereich; missing or unknown names show a folder. */
export function SectionIcon({ icon, className }: { icon?: string; className?: string }) {
  return createElement((icon && BY_NAME.get(icon)) || FolderIcon, { 'aria-hidden': true, className })
}
