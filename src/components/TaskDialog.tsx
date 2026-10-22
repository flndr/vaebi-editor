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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import type { NewTaskInput } from '@/features/raci/raci.operations'
import type { SectionOption } from './RaciRow'

interface TaskDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  sections: readonly SectionOption[]
  /** Preselected section (the currently opened one), `null` in "Alle Aufgaben". */
  defaultSectionId: string | null
  /** Status new tasks receive (shown in the description). */
  defaultStatus: string
  onCreate: (input: NewTaskInput) => void
}

export function TaskDialog({ open, onOpenChange, sections, defaultSectionId, defaultStatus, onCreate }: TaskDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Neue Aufgabe</DialogTitle>
          <DialogDescription>
            Die Aufgabe wird mit Status „{defaultStatus}“ und ohne Zuordnungen angelegt.
          </DialogDescription>
        </DialogHeader>
        {/* Mounted only while open, so the form starts empty every time. */}
        <TaskForm sections={sections} defaultSectionId={defaultSectionId} onCreate={onCreate} onCancel={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}

function TaskForm({
  sections,
  defaultSectionId,
  onCreate,
  onCancel,
}: Omit<TaskDialogProps, 'open' | 'onOpenChange' | 'defaultStatus'> & { onCancel: () => void }) {
  const [title, setTitle] = useState('')
  const [sectionId, setSectionId] = useState(defaultSectionId ?? '')
  const [outcome, setOutcome] = useState('')
  const [description, setDescription] = useState('')
  const [submitted, setSubmitted] = useState(false)

  const titleError = title.trim() === '' ? 'Bitte eine Aufgabenbezeichnung eingeben.' : null
  const sectionError = sectionId === '' ? 'Bitte einen Themenbereich wählen.' : null

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    setSubmitted(true)
    if (titleError || sectionError) return
    onCreate({ sectionId, title, outcome, description })
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4" noValidate>
      <div className="grid gap-1.5">
        <Label htmlFor="new-task-title">Aufgabenbezeichnung *</Label>
        <Input
          id="new-task-title"
          autoFocus
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          aria-invalid={submitted && titleError !== null}
        />
        {submitted && titleError && <p className="text-xs text-destructive">{titleError}</p>}
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="new-task-section">Themenbereich *</Label>
        <Select value={sectionId} onValueChange={setSectionId}>
          <SelectTrigger id="new-task-section" className="w-full" aria-invalid={submitted && sectionError !== null}>
            <SelectValue placeholder="Themenbereich wählen" />
          </SelectTrigger>
          <SelectContent position="popper">
            {sections.map((section) => (
              <SelectItem key={section.id} value={section.id}>
                {section.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {submitted && sectionError && <p className="text-xs text-destructive">{sectionError}</p>}
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="new-task-outcome">Ergebnis (optional)</Label>
        <Textarea
          id="new-task-outcome"
          rows={2}
          placeholder="Erwartetes Ergebnis der Aufgabe"
          value={outcome}
          onChange={(event) => setOutcome(event.target.value)}
        />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="new-task-description">Beschreibung (optional)</Label>
        <Textarea
          id="new-task-description"
          rows={3}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Abbrechen
        </Button>
        <Button type="submit">Aufgabe anlegen</Button>
      </DialogFooter>
    </form>
  )
}
