import { useState } from 'react'
import { toast } from 'sonner'
import type { RaciEditorActions } from '@/app/useRaciEditor'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { renumber } from '@/features/raci/raci.numbering'
import { countRoleAssignments, validateRoleInput } from '@/features/raci/raci.structure'
import type { RaciDocument, RaciSection } from '@/features/raci/raci.types'
import { DocumentSettingsDialog } from './DocumentSettingsDialog'
import { RoleDialog } from './RoleDialog'
import { SectionDialog } from './SectionDialog'

/** Which structural dialog is open (roles, Themenbereiche, document settings, numbers, new matrix). */
export type StructureDialog =
  | { kind: 'addRole' }
  | { kind: 'editRole'; roleId: string }
  | { kind: 'deleteRole'; roleId: string }
  | { kind: 'addSection' }
  | { kind: 'editSection'; sectionId: string }
  | { kind: 'deleteSection'; sectionId: string }
  | { kind: 'settings' }
  | { kind: 'renumber' }
  | { kind: 'newDocument' }

interface StructureDialogsProps {
  dialog: StructureDialog | null
  onClose: () => void
  doc: RaciDocument
  actions: RaciEditorActions
  onSectionCreated: (section: RaciSection) => void
  onNewDocument: () => void
  /** IDs changed (renumbering or its undo): old → new, for selections and folded Themenbereiche. */
  onRenumbered: (taskIds: ReadonlyMap<string, string>, sectionIds: ReadonlyMap<string, string>) => void
}

export function StructureDialogs({
  dialog,
  onClose,
  doc,
  actions,
  onSectionCreated,
  onNewDocument,
  onRenumbered,
}: StructureDialogsProps) {
  const closeOnDismiss = (open: boolean) => !open && onClose()
  const role =
    dialog && 'roleId' in dialog ? doc.roles.find((candidate) => candidate.id === dialog.roleId) : undefined
  const section =
    dialog && 'sectionId' in dialog ? doc.sections.find((candidate) => candidate.id === dialog.sectionId) : undefined

  const offerUndo = (message: string, description: string) =>
    toast(message, {
      description,
      duration: 8000,
      action: {
        label: 'Rückgängig',
        onClick: () => {
          if (!actions.undoStructuralChange()) {
            toast.error('Rückgängig nicht mehr möglich', { description: 'Die Matrix wurde inzwischen geändert.' })
          }
        },
      },
    })

  return (
    <>
      <RoleDialog
        open={dialog?.kind === 'addRole' || (dialog?.kind === 'editRole' && Boolean(role))}
        onOpenChange={closeOnDismiss}
        initial={dialog?.kind === 'editRole' && role ? { id: role.id, name: role.name, description: role.description ?? '' } : undefined}
        validate={(input) => validateRoleInput(doc, input, dialog?.kind === 'editRole' ? dialog.roleId : undefined)}
        onSubmit={(input) => {
          if (dialog?.kind === 'editRole') actions.updateRole(dialog.roleId, input)
          else if (actions.addRole(input)) toast.success('Rolle angelegt', { description: `${input.id.trim()} · ${input.name.trim()}` })
          onClose()
        }}
      />

      <SectionDialog
        open={dialog?.kind === 'addSection' || (dialog?.kind === 'editSection' && Boolean(section))}
        onOpenChange={closeOnDismiss}
        initial={dialog?.kind === 'editSection' && section ? { title: section.title, icon: section.icon } : undefined}
        onSubmit={(input) => {
          if (dialog?.kind === 'editSection') {
            actions.updateSection(dialog.sectionId, input)
          } else {
            const created = actions.addSection(input)
            if (created) onSectionCreated(created)
          }
          onClose()
        }}
      />

      <DocumentSettingsDialog
        open={dialog?.kind === 'settings'}
        onOpenChange={closeOnDismiss}
        doc={doc}
        onSubmit={(meta, statuses, defaultStatus) => {
          actions.updateMeta(meta)
          actions.updateStatuses(statuses, defaultStatus)
          onClose()
          toast.success('Einstellungen gespeichert')
        }}
      />

      <AlertDialog open={dialog?.kind === 'deleteRole' && Boolean(role)} onOpenChange={closeOnDismiss}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Rolle löschen?</AlertDialogTitle>
            <AlertDialogDescription>
              Die Spalte „{role?.id} – {role?.name}“ wird entfernt
              {role && countRoleAssignments(doc, role.id) > 0
                ? `, mit ${countRoleAssignments(doc, role.id)} Zuordnungen.`
                : '. Sie enthält keine Zuordnungen.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Abbrechen</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (role && actions.deleteRole(role.id)) offerUndo('Rolle gelöscht', `${role.id} · ${role.name}`)
                onClose()
              }}
            >
              Löschen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {dialog?.kind === 'deleteSection' && section && (
        <DeleteSectionDialog
          section={section}
          others={doc.sections.filter((candidate) => candidate.id !== section.id)}
          onCancel={onClose}
          onConfirm={(moveTasksTo) => {
            if (actions.deleteSection(section.id, { moveTasksTo })) {
              offerUndo(
                'Themenbereich gelöscht',
                moveTasksTo
                  ? `„${section.title}“ – Aufgaben verschoben nach „${doc.sections.find((s) => s.id === moveTasksTo)?.title}“`
                  : `„${section.title}“`,
              )
            }
            onClose()
          }}
        />
      )}

      {dialog?.kind === 'renumber' && (
        <RenumberDialog
          doc={doc}
          onCancel={onClose}
          onConfirm={() => {
            onClose()
            const result = actions.renumber()
            if (!result) return
            onRenumbered(result.taskIds, result.sectionIds)
            toast('Nummern neu vergeben', {
              description: `${changeSummary(result.taskIds.size, result.sectionIds.size)} neu nummeriert.`,
              duration: 8000,
              action: {
                label: 'Rückgängig',
                onClick: () => {
                  if (actions.undoStructuralChange()) onRenumbered(invert(result.taskIds), invert(result.sectionIds))
                  else toast.error('Rückgängig nicht mehr möglich', { description: 'Die Matrix wurde inzwischen geändert.' })
                },
              },
            })
          }}
        />
      )}

      <AlertDialog open={dialog?.kind === 'newDocument'} onOpenChange={closeOnDismiss}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Neue leere Matrix anlegen?</AlertDialogTitle>
            <AlertDialogDescription>
              Alle Rollen, Themenbereiche und Aufgaben werden entfernt. Exportieren Sie den aktuellen Stand
              vorher, falls Sie ihn behalten möchten.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Abbrechen</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                actions.newDocument()
                onNewDocument()
                onClose()
                toast.success('Neue leere Matrix angelegt')
              }}
            >
              Neue Matrix
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

function DeleteSectionDialog({
  section,
  others,
  onCancel,
  onConfirm,
}: {
  section: RaciSection
  others: RaciSection[]
  onCancel: () => void
  onConfirm: (moveTasksTo: string | undefined) => void
}) {
  const taskCount = section.tasks.length
  const [mode, setMode] = useState<'move' | 'delete'>(others.length > 0 ? 'move' : 'delete')
  const [target, setTarget] = useState(others[0]?.id ?? '')

  return (
    <AlertDialog open onOpenChange={(open) => !open && onCancel()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Themenbereich löschen?</AlertDialogTitle>
          <AlertDialogDescription>
            „{section.title}“ wird entfernt.
            {taskCount === 0 && ' Er enthält keine Aufgaben.'}
            {taskCount > 0 &&
              others.length === 0 &&
              ` Seine ${taskCount === 1 ? 'Aufgabe wird' : `${taskCount} Aufgaben werden`} mitgelöscht.`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {taskCount > 0 && others.length > 0 && (
          <fieldset className="grid gap-3 text-sm">
            <legend className="mb-2 font-medium">
              Was soll mit {taskCount === 1 ? 'der Aufgabe' : `den ${taskCount} Aufgaben`} geschehen?
            </legend>
            <div className="flex flex-wrap items-center gap-2">
              <input
                id="delete-section-move"
                type="radio"
                name="delete-section-mode"
                className="size-4 accent-primary"
                checked={mode === 'move'}
                onChange={() => setMode('move')}
              />
              <Label htmlFor="delete-section-move" className="font-normal">
                Verschieben nach
              </Label>
              <Select
                value={target}
                onValueChange={(value) => {
                  setTarget(value)
                  setMode('move')
                }}
              >
                <SelectTrigger size="sm" className="min-w-0 flex-1" aria-label="Ziel-Themenbereich">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent position="popper">
                  {others.map((other) => (
                    <SelectItem key={other.id} value={other.id}>
                      {other.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <input
                id="delete-section-delete"
                type="radio"
                name="delete-section-mode"
                className="size-4 accent-primary"
                checked={mode === 'delete'}
                onChange={() => setMode('delete')}
              />
              <Label htmlFor="delete-section-delete" className="font-normal">
                Aufgaben mitlöschen
              </Label>
            </div>
          </fieldset>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel>Abbrechen</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={() => onConfirm(taskCount > 0 && mode === 'move' && target ? target : undefined)}
          >
            Löschen
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

const invert = (ids: ReadonlyMap<string, string>) => new Map([...ids].map(([from, to]) => [to, from]))

/** "5 Aufgaben und 2 Themenbereiche", "1 Aufgabe" … */
function changeSummary(tasks: number, sections: number, total?: number): string {
  const parts = [
    tasks > 0 && (total === undefined ? `${tasks} ${tasks === 1 ? 'Aufgabe' : 'Aufgaben'}` : `${tasks} von ${total} Aufgaben`),
    sections > 0 && `${sections} ${sections === 1 ? 'Themenbereich' : 'Themenbereiche'}`,
  ].filter(Boolean)
  return parts.join(' und ')
}

/** Confirms renumbering, with how many numbers change and what that means for references. */
function RenumberDialog({ doc, onCancel, onConfirm }: { doc: RaciDocument; onCancel: () => void; onConfirm: () => void }) {
  const [result] = useState(() => renumber(doc))
  const total = doc.sections.reduce((sum, section) => sum + section.tasks.length, 0)
  const tasks = result.taskIds.size
  const sections = result.sectionIds.size
  const nothingToDo = tasks + sections === 0
  return (
    <AlertDialog open onOpenChange={(open) => !open && onCancel()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{nothingToDo ? 'Nummern sind fortlaufend' : 'Nummern neu vergeben?'}</AlertDialogTitle>
          <AlertDialogDescription asChild>
            {nothingToDo ? (
              <p>Alle Themenbereiche und Aufgaben sind bereits in der aktuellen Reihenfolge nummeriert.</p>
            ) : (
              <div className="flex flex-col gap-2">
                <p>
                  Themenbereiche und Aufgaben werden in der aktuellen Reihenfolge neu nummeriert (1, 2, 3 … und 1.1,
                  1.2, 1.3 …). Lücken von gelöschten Aufgaben verschwinden.
                </p>
                <p>
                  <strong className="font-semibold text-foreground">
                    {changeSummary(tasks, sections, total)} {tasks + sections === 1 ? 'erhält' : 'erhalten'} eine neue
                    Nummer.
                  </strong>{' '}
                  Verweise auf die bisherigen Nummern – etwa in Confluence, E-Mails oder Protokollen – passen danach
                  nicht mehr. Die Confluence-Seite am besten danach neu einfügen.
                </p>
              </div>
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{nothingToDo ? 'Schließen' : 'Abbrechen'}</AlertDialogCancel>
          {!nothingToDo && <AlertDialogAction onClick={onConfirm}>Neu nummerieren</AlertDialogAction>}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
