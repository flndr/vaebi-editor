import { z } from 'zod'
import { de } from 'zod/locales'
import { RACI_VALUES } from './raci.types'

z.config(de())

/**
 * Format identifier with the German letters (V, A, E, B, I). Older identifiers
 * (`raci-matrix/v1`) are converted on import, see `raci.migrate.ts`.
 */
export const SCHEMA_ID = 'raci-matrix/v2'

const nonEmptyString = (message: string) =>
  z.string().refine((value) => value.trim().length > 0, { message })

export const raciCellSchema = z.enum([...RACI_VALUES, ''], {
  error: (issue) =>
    `Ungültiger Wert ${JSON.stringify(issue.input)} (erlaubt: V, A, B, I, V/A oder leer)`,
})

export const raciRoleSchema = z.looseObject({
  id: nonEmptyString('Rollen-ID darf nicht leer sein'),
  name: z.string(),
  description: z.string().optional(),
})

// Known keys are declared in the order of the source file. All objects are loose so that
// unknown fields survive import and export unchanged.
export const raciTaskSchema = z.looseObject({
  id: nonEmptyString('Aufgaben-ID darf nicht leer sein'),
  title: nonEmptyString('Aufgabenbezeichnung darf nicht leer sein'),
  /** Expected result of the task (plain text, may contain line breaks). */
  outcome: z.string().optional(),
  description: z.string().optional(),
  assignments: z.record(z.string(), raciCellSchema),
  /**
   * Abbreviation of the one role with decision authority (E), independent of the other values;
   * missing or `null` means no role has it.
   */
  decisionAuthority: z.string().nullable().optional(),
  status: z.string(),
  comment: z.string().optional(),
  decisionLog: z.array(z.unknown()).optional(),
})

export const raciSectionSchema = z.looseObject({
  id: nonEmptyString('Themenbereichs-ID darf nicht leer sein'),
  title: z.string(),
  /** Name of the icon shown in the navigation (see `section-icons.ts`); unknown names fall back to a folder. */
  icon: z.string().optional(),
  tasks: z.array(raciTaskSchema),
})

const workflowSchema = z.looseObject({
  recommendedStatuses: z.array(z.string()).optional(),
  defaultTaskStatus: z.string().optional(),
})

/**
 * Highest numbers given out so far that no ID shows any more (e.g. of deleted tasks), so they are
 * not given out again; maintained by the app (see `raci.numbering.ts`). `lastTask` maps the
 * section number ("1" for `S01`) to the highest task number.
 */
const numberingSchema = z.looseObject({
  lastSection: z.number().int().nonnegative().optional(),
  lastTask: z.record(z.string(), z.number().int().nonnegative()).optional(),
})

export const raciDocumentSchema = z
  .looseObject({
    schema: z.literal(SCHEMA_ID, {
      error: () =>
        `Unbekanntes Format: Feld „schema“ muss „${SCHEMA_ID}“ sein (ältere Dateien mit „raci-matrix/v1“ werden umgestellt)`,
    }),
    title: z.string(),
    version: z.string(),
    status: z.string(),
    // Empty lists are valid: a new matrix starts without roles and Themenbereiche.
    roles: z.array(raciRoleSchema),
    sections: z.array(raciSectionSchema),
    workflow: workflowSchema.optional(),
    numbering: numberingSchema.optional(),
  })
  .superRefine((doc, ctx) => {
    const roleIds = new Set<string>()
    doc.roles.forEach((role, roleIndex) => {
      if (roleIds.has(role.id)) {
        ctx.addIssue({
          code: 'custom',
          message: `Rollen-ID „${role.id}“ ist mehrfach vorhanden`,
          path: ['roles', roleIndex, 'id'],
        })
      }
      roleIds.add(role.id)
    })

    const sectionIds = new Set<string>()
    const taskIds = new Set<string>()
    doc.sections.forEach((section, sectionIndex) => {
      if (sectionIds.has(section.id)) {
        ctx.addIssue({
          code: 'custom',
          message: `Themenbereichs-ID „${section.id}“ ist mehrfach vorhanden`,
          path: ['sections', sectionIndex, 'id'],
        })
      }
      sectionIds.add(section.id)

      section.tasks.forEach((task, taskIndex) => {
        const taskPath = ['sections', sectionIndex, 'tasks', taskIndex]
        if (taskIds.has(task.id)) {
          ctx.addIssue({
            code: 'custom',
            message: `Aufgaben-ID „${task.id}“ ist mehrfach vorhanden`,
            path: [...taskPath, 'id'],
          })
        }
        taskIds.add(task.id)

        if (typeof task.decisionAuthority === 'string' && !roleIds.has(task.decisionAuthority)) {
          ctx.addIssue({
            code: 'custom',
            message: `Unbekannte Rolle „${task.decisionAuthority}“ als Entscheidungsbefugnis (nicht in „roles“ definiert)`,
            path: [...taskPath, 'decisionAuthority'],
          })
        }

        for (const roleId of Object.keys(task.assignments)) {
          if (!roleIds.has(roleId)) {
            ctx.addIssue({
              code: 'custom',
              message: `Unbekannte Rolle „${roleId}“ (nicht in „roles“ definiert)`,
              path: [...taskPath, 'assignments', roleId],
            })
          }
        }
      })
    })
  })
