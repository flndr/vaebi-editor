import { CopyIcon } from 'lucide-react'
import { useMemo, useRef } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { buildDocPage } from '@/features/raci/raci.docs'
import type { RaciDocument, RaciSection } from '@/features/raci/raci.types'
import { toWikiMarkup } from '@/features/raci/raci.wiki'
import { cn } from '@/lib/utils'
import { ConfluencePreview } from './ConfluencePreview'
import { SEGMENTED, SEGMENTED_ITEM } from './raci-styles'

export type DocsMode = 'preview' | 'markup'

/** "Vorschau | Wiki-Markup" – shown in the card header of the documentation view. */
export function DocsModeSwitch({ mode, onChange }: { mode: DocsMode; onChange: (mode: DocsMode) => void }) {
  return (
    <ToggleGroup
      type="single"
      size="sm"
      spacing={0}
      className={SEGMENTED}
      value={mode}
      onValueChange={(value) => value && onChange(value as DocsMode)}
      aria-label="Darstellung"
    >
      <ToggleGroupItem value="preview" className={cn(SEGMENTED_ITEM, 'h-7')}>
        Vorschau
      </ToggleGroupItem>
      <ToggleGroupItem value="markup" className={cn(SEGMENTED_ITEM, 'h-7')}>
        Wiki-Markup
      </ToggleGroupItem>
    </ToggleGroup>
  )
}

/** Copies text; falls back to the old copy command where the Clipboard API is missing. */
async function copyText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value)
    return true
  } catch {
    const field = document.createElement('textarea')
    field.value = value
    field.setAttribute('readonly', '')
    field.style.position = 'fixed'
    field.style.opacity = '0'
    document.body.append(field)
    field.select()
    try {
      return document.execCommand('copy')
    } catch {
      return false
    } finally {
      field.remove()
    }
  }
}

interface DocsViewProps {
  doc: RaciDocument
  /** The Themenbereiche in scope (all, or the selected one). */
  sections: readonly RaciSection[]
  mode: DocsMode
}

/**
 * The documentation for Confluence as one page: a preview in the look of Confluence, or the wiki
 * markup to copy into Confluence.
 */
export function DocsView({ doc, sections, mode }: DocsViewProps) {
  const page = useMemo(() => buildDocPage(doc, sections), [doc, sections])
  const markup = useMemo(() => toWikiMarkup(page.blocks), [page])
  const markupRef = useRef<HTMLTextAreaElement>(null)

  const copy = async (value: string, what: string) => {
    if (await copyText(value)) {
      toast.success(`${what} kopiert`)
    } else {
      markupRef.current?.select()
      toast.warning('Kopieren nicht möglich', { description: 'Bitte den Text markieren und mit Strg+C kopieren.' })
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b px-5 py-2.5">
        <div className="flex min-w-0 items-center gap-1.5 text-sm">
          <span className="shrink-0 text-muted-foreground">Seitentitel:</span>
          <span className="truncate font-medium" data-testid="docs-page-title">
            {page.title}
          </span>
          <Button
            variant="ghost"
            size="icon-xs"
            className="text-muted-foreground hover:text-foreground"
            aria-label="Seitentitel kopieren"
            title="Seitentitel kopieren"
            onClick={() => void copy(page.title, 'Seitentitel')}
          >
            <CopyIcon />
          </Button>
        </div>
        <Button size="sm" className="ml-auto" onClick={() => void copy(markup, 'Wiki-Markup')}>
          <CopyIcon /> Markup kopieren
        </Button>
      </div>

      {mode === 'preview' ? (
        <div className="min-h-0 flex-1 overflow-auto bg-muted/40 p-6">
          <ConfluencePreview page={page} />
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-2 p-4">
          <textarea
            ref={markupRef}
            readOnly
            value={markup}
            wrap="off"
            spellCheck={false}
            aria-label="Wiki-Markup der Seite"
            onFocus={(event) => event.currentTarget.select()}
            className="min-h-0 flex-1 resize-none rounded-md border bg-muted/30 p-3 font-mono text-xs leading-5 outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          />
          <p className="text-xs text-muted-foreground">
            In Confluence: Seite „{page.title}“ bearbeiten › Einfügen (+) › Markup › Confluence-Wiki, Text einfügen.
          </p>
        </div>
      )}
    </div>
  )
}
