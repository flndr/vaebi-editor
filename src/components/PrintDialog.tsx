import { PrinterIcon } from 'lucide-react'
import { useId, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { buildDocPage } from '@/features/raci/raci.docs'
import { sectionNumber, taskNumber } from '@/features/raci/raci.numbering'
import type { RaciDocument, RaciSection } from '@/features/raci/raci.types'
import { cn } from '@/lib/utils'
import { ConfluencePreview } from './ConfluencePreview'
import { PrintJob } from './PrintJob'
import { ResponsibilityBadge, ValueBadges } from './RaciCell'
import { LETTER_TEXTS } from './raci-styles'

const PRINT_FONT = "'Inter Variable', 'Segoe UI', sans-serif"
const CELL = 'border border-[#C1C7D0] px-1.5 py-1'

const formatDate = (date: Date) => date.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' })

/** The matrix as a table on landscape pages; the table header repeats on every page. */
export function PrintMatrix({ doc, sections, scope, now }: { doc: RaciDocument; sections: readonly RaciSection[]; scope: string; now: Date }) {
  return (
    <section className="bg-white text-[11px] leading-snug text-[#172B4D] [page:matrix]" style={{ fontFamily: PRINT_FONT }}>
      <header className="mb-3 flex items-end justify-between gap-6 border-b border-[#C1C7D0] pb-2">
        <div>
          <h1 className="text-[18px] font-semibold">{doc.title}</h1>
          <p className="text-[#5E6C84]">{[doc.version && `Version ${doc.version}`, doc.status].filter(Boolean).join(' · ')}</p>
        </div>
        <p className="text-right text-[#5E6C84]">
          Stand {formatDate(now)}
          <br />
          {scope}
        </p>
      </header>
      <table className="w-full border-collapse">
        <thead>
          <tr className="bg-[#F4F5F7] text-left">
            <th className={cn(CELL, 'w-12')}>Nr.</th>
            <th className={CELL}>Aufgabe</th>
            {doc.roles.map((role) => (
              <th key={role.id} className={cn(CELL, 'w-16 text-center')}>
                {role.id}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sections.map((section) => (
            <PrintSectionRows key={section.id} doc={doc} section={section} />
          ))}
        </tbody>
      </table>
      <footer className="mt-3 flex flex-col gap-1 break-inside-avoid text-[10px] text-[#5E6C84]">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {LETTER_TEXTS.map(({ letter, label }) => (
            <span key={letter} className="inline-flex items-center gap-1">
              <ResponsibilityBadge letter={letter} /> {label}
            </span>
          ))}
        </p>
        <p>
          <span className="font-semibold">Rollen:</span>{' '}
          {doc.roles.map((role) => `${role.id} ${role.name}`).join(' · ')}
        </p>
      </footer>
    </section>
  )
}

/** A Themenbereich row and its tasks. */
function PrintSectionRows({ doc, section }: { doc: RaciDocument; section: RaciSection }) {
  const index = doc.sections.findIndex((entry) => entry.id === section.id)
  return (
    <>
      <tr className="break-after-avoid">
        <td colSpan={doc.roles.length + 2} className={cn(CELL, 'bg-[#FAFBFC] font-semibold')}>
          {sectionNumber(section.id, index)} {section.title}
        </td>
      </tr>
      {section.tasks.map((task) => (
        <tr key={task.id} className="break-inside-avoid">
          <td className={cn(CELL, 'font-mono text-[10px] text-[#5E6C84]')}>{taskNumber(task.id)}</td>
          <td className={CELL}>
            {task.title}
            {task.outcome && <span className="block text-[10px] text-[#5E6C84]">{task.outcome}</span>}
          </td>
          {doc.roles.map((role) => (
            <td key={role.id} className={cn(CELL, 'text-center')}>
              <ValueBadges value={task.assignments[role.id] ?? ''} decision={task.decisionAuthority === role.id} />
            </td>
          ))}
        </tr>
      ))}
    </>
  )
}

/** One block per task, as on the Confluence page, on portrait pages. */
export function PrintTasks({ doc, sections, now }: { doc: RaciDocument; sections: readonly RaciSection[]; now: Date }) {
  return (
    <section className="[page:portrait]">
      <ConfluencePreview page={buildDocPage(doc, sections, now)} bare />
    </section>
  )
}

interface PrintDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  doc: RaciDocument
  /** The Themenbereiche to print (the selected one, or all). */
  sections: readonly RaciSection[]
  /** "Alle Themenbereiche" or the selected one, shown in the dialog and on the pages. */
  scope: string
}

/** Chooses what to print (matrix and/or one block per task) and prints it. */
export function PrintDialog({ open, onOpenChange, doc, sections, scope }: PrintDialogProps) {
  const id = useId()
  const [matrix, setMatrix] = useState(true)
  const [tasks, setTasks] = useState(true)
  const [job, setJob] = useState<{ matrix: boolean; tasks: boolean; now: Date } | null>(null)

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Drucken / als PDF speichern</DialogTitle>
            <DialogDescription>Umfang: {scope}. Im Druckfenster des Browsers lässt sich auch „Als PDF speichern“ wählen.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3 py-1">
            <div className="flex items-center gap-3">
              <Switch id={`${id}-matrix`} checked={matrix} onCheckedChange={setMatrix} />
              <Label htmlFor={`${id}-matrix`} className="font-normal">
                Matrix als Tabelle (Querformat)
              </Label>
            </div>
            <div className="flex items-center gap-3">
              <Switch id={`${id}-tasks`} checked={tasks} onCheckedChange={setTasks} />
              <Label htmlFor={`${id}-tasks`} className="font-normal">
                Je Aufgabe, wie in Confluence (Hochformat)
              </Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Abbrechen
            </Button>
            <Button
              disabled={!matrix && !tasks}
              onClick={() => {
                onOpenChange(false)
                setJob({ matrix, tasks, now: new Date() })
              }}
            >
              <PrinterIcon /> Drucken…
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {job && (
        <PrintJob onDone={() => setJob(null)}>
          {job.matrix && <PrintMatrix doc={doc} sections={sections} scope={scope} now={job.now} />}
          {job.tasks && (
            <div className={cn(job.matrix && 'break-before-page')}>
              <PrintTasks doc={doc} sections={sections} now={job.now} />
            </div>
          )}
        </PrintJob>
      )}
    </>
  )
}
