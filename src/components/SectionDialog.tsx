import { useState } from 'react'
import type { FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { DEFAULT_SECTION_ICON, validateSectionInput } from '@/features/raci/raci.structure'
import type { SectionInput } from '@/features/raci/raci.structure'
import { cn } from '@/lib/utils'
import { SECTION_ICONS } from './section-icons'

interface SectionDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Values of the Themenbereich being edited; omitted when creating a new one. */
  initial?: SectionInput
  onSubmit: (input: SectionInput) => void
}

export function SectionDialog({ open, onOpenChange, initial, onSubmit }: SectionDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{initial ? 'Themenbereich bearbeiten' : 'Neuer Themenbereich'}</DialogTitle>
          <DialogDescription>Themenbereiche gliedern die Aufgaben in der Navigation.</DialogDescription>
        </DialogHeader>
        {/* Mounted only while open, so the form starts from the current values every time. */}
        <SectionForm initial={initial} onSubmit={onSubmit} onCancel={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}

function SectionForm({
  initial,
  onSubmit,
  onCancel,
}: Pick<SectionDialogProps, 'initial' | 'onSubmit'> & { onCancel: () => void }) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [icon, setIcon] = useState(initial?.icon ?? DEFAULT_SECTION_ICON)
  const [submitted, setSubmitted] = useState(false)
  const errors = validateSectionInput({ title, icon })

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    setSubmitted(true)
    if (!errors.title) onSubmit({ title, icon })
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4" noValidate>
      <div className="grid gap-1.5">
        <Label htmlFor="section-title">Titel *</Label>
        <Input
          id="section-title"
          autoFocus
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          aria-invalid={submitted && Boolean(errors.title)}
        />
        {submitted && errors.title && <p className="text-xs text-destructive">{errors.title}</p>}
      </div>
      <fieldset className="grid gap-1.5">
        <legend className="mb-1.5 text-sm font-medium">Symbol</legend>
        <div role="radiogroup" aria-label="Symbol" className="grid grid-cols-8 gap-1.5">
          {SECTION_ICONS.map(({ name, label, Icon }) => (
            <button
              key={name}
              type="button"
              role="radio"
              aria-checked={icon === name}
              aria-label={label}
              title={label}
              onClick={() => setIcon(name)}
              className={cn(
                'flex aspect-square items-center justify-center rounded-md border text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50',
                icon === name &&
                  'border-blue-300 bg-blue-50 text-blue-700 hover:bg-blue-50 hover:text-blue-700 dark:border-blue-500/50 dark:bg-blue-500/15 dark:text-blue-300',
              )}
            >
              <Icon className="size-[18px]" aria-hidden />
            </button>
          ))}
        </div>
      </fieldset>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Abbrechen
        </Button>
        <Button type="submit">{initial ? 'Speichern' : 'Themenbereich anlegen'}</Button>
      </DialogFooter>
    </form>
  )
}
