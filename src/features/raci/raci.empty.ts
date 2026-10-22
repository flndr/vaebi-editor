import { SCHEMA_ID } from './raci.schema'
import type { RaciDocument } from './raci.types'
import { DEFAULT_TASK_STATUSES } from './raci.workflow'

/** A new, empty matrix: no roles, no Themenbereiche. */
export function createEmptyDocument(): RaciDocument {
  return {
    schema: SCHEMA_ID,
    title: 'Neue Verantwortungsmatrix',
    version: '0.1.0',
    status: 'Entwurf',
    roles: [],
    sections: [],
    workflow: {
      recommendedStatuses: [...DEFAULT_TASK_STATUSES],
      defaultTaskStatus: DEFAULT_TASK_STATUSES[0],
    },
  }
}
