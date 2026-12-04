// What only the owner knows, in one place: name, year and links (footer, header icon, download buttons).

const sourceUrl = 'https://github.com/flndr/vaebi-editor'

export const site = {
  /** Name as shown in the footer. */
  name: 'Tom Flander',
  /** Year of the project (footer), not automatically the current one. */
  year: '2026',
  sourceUrl,
  releasesUrl: `${sourceUrl}/releases`,
  /** Always the newest single file. */
  downloadUrl: `${sourceUrl}/releases/latest/download/vaebi-editor.html`,
  /** More projects; the name in the footer leads there as well. */
  portfolioUrl: 'https://github.com/flndr',
}

/** A link as one reads it: without https:// and a trailing slash. */
export const displayUrl = (url: string) => url.replace(/^https?:\/\//, '').replace(/\/$/, '')
