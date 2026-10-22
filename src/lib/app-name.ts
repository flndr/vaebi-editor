/** Name of the app (browser tab, header, Confluence notice). The document itself stays a "Verantwortungsmatrix". */
export const APP_NAME = 'VAEBI-Editor'

/**
 * Which build this is, for the menu ⋯: "Build 12 vom 22.10.2026" for a release (the number of
 * the GitHub release), "Entwicklungsstand" for a local build or the dev server.
 */
export function appVersionText(build: string = __APP_BUILD__, builtAt: string = __APP_BUILD_DATE__): string {
  if (!build) return 'Entwicklungsstand'
  const date = new Date(builtAt)
  return Number.isNaN(date.getTime())
    ? `Build ${build}`
    : `Build ${build} vom ${date.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' })}`
}
