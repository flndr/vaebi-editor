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
import { Textarea } from '@/components/ui/textarea'
import type { RoleErrors, RoleInput } from '@/features/raci/raci.structure'

interface RoleDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Values of the role being edited; omitted when adding a new role. */
  initial?: RoleInput
  validate: (input: RoleInput) => RoleErrors
  onSubmit: (input: RoleInput) => void
}

export function RoleDialog({ open, onOpenChange, initial, validate, onSubmit }: RoleDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{initial ? 'Rolle bearbeiten' : 'Neue Rolle'}</DialogTitle>
          <DialogDescription>
            {initial
              ? 'Ein geändertes Kürzel wird in allen Zuordnungen übernommen.'
              : 'Die Rolle wird als neue Spalte angelegt; alle Aufgaben erhalten dort zunächst keine Zuordnung.'}
          </DialogDescription>
        </DialogHeader>
        <RoleForm initial={initial} validate={validate} onSubmit={onSubmit} onCancel={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}

function RoleForm({
  initial,
  validate,
  onSubmit,
  onCancel,
}: Pick<RoleDialogProps, 'initial' | 'validate' | 'onSubmit'> & { onCancel: () => void }) {
  const [input, setInput] = useState<RoleInput>(initial ?? { id: '', name: '', description: '' })
  const [submitted, setSubmitted] = useState(false)
  const errors = validate(input)
  const set = (field: keyof RoleInput) => (event: { target: { value: string } }) =>
    setInput((current) => ({ ...current, [field]: event.target.value }))

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    setSubmitted(true)
    if (Object.keys(errors).length === 0) onSubmit(input)
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4" noValidate>
      <div className="grid grid-cols-[8rem_1fr] gap-3">
        <div className="grid content-start gap-1.5">
          <Label htmlFor="role-id">Kürzel *</Label>
          <Input
            id="role-id"
            autoFocus={!initial}
            value={input.id}
            onChange={set('id')}
            placeholder="z. B. PO"
            aria-invalid={submitted && Boolean(errors.id)}
          />
        </div>
        <div className="grid content-start gap-1.5">
          <Label htmlFor="role-name">Name *</Label>
          <Input
            id="role-name"
            autoFocus={Boolean(initial)}
            value={input.name}
            onChange={set('name')}
            placeholder="z. B. Product Owner"
            aria-invalid={submitted && Boolean(errors.name)}
          />
        </div>
        {submitted && (errors.id || errors.name) && (
          <div className="col-span-2 -mt-1 grid gap-0.5 text-xs text-destructive">
            {errors.id && <p>{errors.id}</p>}
            {errors.name && <p>{errors.name}</p>}
          </div>
        )}
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="role-description">Beschreibung</Label>
        <Textarea id="role-description" rows={3} value={input.description ?? ''} onChange={set('description')} />
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Abbrechen
        </Button>
        <Button type="submit">{initial ? 'Speichern' : 'Rolle anlegen'}</Button>
      </DialogFooter>
    </form>
  )
}
